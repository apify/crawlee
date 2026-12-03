import { setTimeout as sleep } from 'node:timers/promises';
import type { ProcessedRequest } from '@crawlee/types';

import { chunkedAsyncIterable, peekableAsyncIterable } from '../iterables.js';
import type { CrawleeLogger } from '../log.js';
import type { Source } from '../request.js';
import type { AddRequestsBatchedResult } from './request-queue.js';
import { activeStorageTransaction, withDirectStorageAccess } from './transaction.js';

export interface DrainRequestBatchesOptions<TItem extends Source> {
    /**
     * The requests to add, already normalized by the caller. Consumed lazily: an unbounded or expensive
     * iterable is only pulled from as far as the batching (and any `maxNewRequests` budget) requires.
     */
    items: AsyncGenerator<TItem>;

    batchSize: number;
    waitBetweenBatchesMillis: number;
    waitForAllRequestsToBeAdded: boolean;
    maxNewRequests?: number;

    log: CrawleeLogger;

    /**
     * Adds a single chunk and reports what it processed.
     *
     * @param isInitial Whether this is the first chunk, which is added before this function returns. Later
     *  chunks land in the background, which is why some callers cache only the first.
     */
    processChunk: (chunk: TItem[], isInitial: boolean) => Promise<ProcessedRequest[]>;

    /**
     * Called with the promise covering every chunk after the first, so the caller can keep its own
     * `isFinished` honest while batches are still landing.
     */
    trackBackgroundBatches?: (batches: Promise<unknown>) => void;
}

/**
 * Drives the chunk-by-chunk half of `addRequestsBatched`: the first chunk is added before returning and the
 * rest continue in the background, paced by `waitBetweenBatchesMillis`.
 *
 * Callers differ only in how a chunk is added and how the input is normalized, so that is all
 * {@apilink DrainRequestBatchesOptions} asks for - the budget arithmetic, the lazy chunking, the
 * over-limit reporting and the transaction handling are identical for everyone and live here. In
 * particular, every caller has to keep its background chunks out of a transaction they will outlive,
 * so that is read from the ambient transaction rather than asked of the caller.
 */
export async function drainRequestBatches<TItem extends Source>(
    options: DrainRequestBatchesOptions<TItem>,
): Promise<AddRequestsBatchedResult> {
    const {
        items,
        batchSize,
        waitBetweenBatchesMillis,
        waitForAllRequestsToBeAdded,
        maxNewRequests,
        log,
        processChunk,
        trackBackgroundBatches,
    } = options;

    const deferred = activeStorageTransaction()?.policy.requestQueue === 'deferred';

    // Leftovers are only reported when the caller waits anyway: draining an async producer just to find
    // them could block indefinitely.
    const reportsOverLimit = maxNewRequests !== undefined && waitForAllRequestsToBeAdded;

    let remainingBudget = maxNewRequests ?? Infinity;

    // Never hand a chunk more than the budget allows, so an over-large final batch cannot overshoot.
    const effectiveChunkSize = maxNewRequests !== undefined ? () => Math.min(batchSize, remainingBudget) : batchSize;

    const chunks = peekableAsyncIterable(chunkedAsyncIterable(items, effectiveChunkSize));
    const chunksIterator = chunks[Symbol.asyncIterator]();

    const addChunk = async (chunk: TItem[], isInitial: boolean) => {
        const processedRequests = await processChunk(chunk, isInitial);

        if (maxNewRequests !== undefined) {
            remainingBudget -= processedRequests.filter((request) => !request.wasAlreadyPresent).length;
        }

        return processedRequests;
    };

    const buildResult = async (
        addedRequests: ProcessedRequest[],
        waitForAll: Promise<ProcessedRequest[]>,
    ): Promise<AddRequestsBatchedResult> => {
        if (!reportsOverLimit) {
            return { addedRequests, waitForAllRequestsToBeAdded: waitForAll };
        }

        // `chunkedAsyncIterable` stops pulling once the budget-derived chunk size hits zero, so whatever
        // is left is still sitting in `items` rather than in a chunk we have seen.
        const requestsOverLimit: Source[] = [];
        for await (const item of items) {
            requestsOverLimit.push(item);
        }

        return { addedRequests, waitForAllRequestsToBeAdded: waitForAll, requestsOverLimit };
    };

    const initialChunk = await chunksIterator.peek();
    if (initialChunk === undefined) {
        return buildResult([], Promise.resolve([]));
    }

    const addedRequests = await addChunk(initialChunk, true);
    await chunksIterator.next();

    if ((await chunksIterator.peek()) === undefined) {
        return buildResult(addedRequests, Promise.resolve([]));
    }

    // Under `deferred` a writer that finishes after commit would have nowhere to put its journal entries.
    const awaitsRemainder = waitForAllRequestsToBeAdded || deferred;

    const backgroundFailures: Error[] = [];
    let backgroundFailuresError: AggregateError | undefined;

    const processRemainingChunks = async () => {
        const added: ProcessedRequest[] = [];
        for await (const chunk of chunks) {
            try {
                added.push(...(await addChunk(chunk, false)));
            } catch (error) {
                if (awaitsRemainder) throw error;
                // Nobody is waiting for this chunk, and losing it must not cost the ones after it.
                log.exception(error as Error, 'A batch of requests could not be added to the queue in the background');
                backgroundFailures.push(error as Error);
            }
            // Under `deferred` no chunk performs backend I/O, so pacing them would only stall the handler.
            await sleep(deferred ? 0 : waitBetweenBatchesMillis);
        }
        // Whoever does await the remainder still learns that it was not added in full.
        if (backgroundFailures.length > 0) {
            backgroundFailuresError = new AggregateError(
                backgroundFailures,
                `${backgroundFailures.length} batch(es) of requests could not be added to the queue; first: ${backgroundFailures[0].message}`,
            );
            throw backgroundFailuresError;
        }
        return added;
    };

    // An un-awaited writer outlives the transaction scope it inherits, so it must not record into a
    // transaction that may already be closed. It writes directly - its write-through additions were never
    // going to be rolled back anyway - which means the requests it adds are not journaled.
    // See `StorageTransactionView.enqueuedUrls`.
    const remainder = awaitsRemainder ? processRemainingChunks() : withDirectStorageAccess(processRemainingChunks);

    // The caller is not obliged to await `remainder`, so give it a handler of its own - an unhandled
    // rejection here would otherwise take the process down. Awaited failures reach the caller, and failed
    // chunks are logged as they happen, so what is left to log here is a failure of the input iterable.
    trackBackgroundBatches?.(
        remainder.catch((error) => {
            if (!awaitsRemainder && error !== backgroundFailuresError) {
                log.exception(error as Error, 'Adding requests to the queue in the background failed');
            }
        }),
    );

    if (awaitsRemainder) {
        addedRequests.push(...(await remainder));
    }

    return buildResult(addedRequests, remainder);
}
