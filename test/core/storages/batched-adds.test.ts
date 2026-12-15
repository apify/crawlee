import type { ProcessedRequest } from '@crawlee/types';
import { describe, expect, it, vitest } from 'vitest';

import { drainRequestBatches } from '../../../packages/core/src/storages/batched-adds.js';
import type { CrawleeLogger } from '../../../packages/core/src/log.js';

async function* threeItems() {
    yield { url: 'https://example.com/1' };
    yield { url: 'https://example.com/2' };
    yield { url: 'https://example.com/3' };
}

function setup(waitForAllRequestsToBeAdded: boolean) {
    const exception = vitest.fn();
    let tracked: Promise<unknown> | undefined;
    const processedUrls: string[] = [];

    const result = drainRequestBatches({
        items: threeItems(),
        batchSize: 1,
        waitBetweenBatchesMillis: 0,
        waitForAllRequestsToBeAdded,
        log: { exception } as unknown as CrawleeLogger,
        processChunk: async (chunk) => {
            if (chunk[0].url.endsWith('/2')) throw new Error('boom');
            processedUrls.push(chunk[0].url);
            return chunk.map((): ProcessedRequest => ({
                uniqueKey: '',
                requestId: '',
                wasAlreadyPresent: false,
                wasAlreadyHandled: false,
            }));
        },
        trackBackgroundBatches: (batches) => {
            tracked = batches;
        },
    });

    return { exception, result, tracked: () => tracked, processedUrls };
}

describe('drainRequestBatches', () => {
    it('logs a failed background batch, still adds the ones after it, and rejects at the end', async () => {
        const { exception, result, tracked, processedUrls } = setup(false);

        const { addedRequests, waitForAllRequestsToBeAdded } = await result;
        expect(addedRequests).toHaveLength(1);
        const rejection = await waitForAllRequestsToBeAdded.catch((error) => error);
        expect(rejection).toBeInstanceOf(AggregateError);
        expect(rejection.message).toContain('boom');
        expect(rejection.errors).toHaveLength(1);
        await tracked();

        expect(processedUrls).toEqual(['https://example.com/1', 'https://example.com/3']);
        expect(exception).toHaveBeenCalledOnce();
    });

    it('rethrows an awaited batch failure without logging it', async () => {
        const { exception, result, tracked } = setup(true);

        await expect(result).rejects.toThrow('boom');
        await tracked();

        expect(exception).not.toHaveBeenCalled();
    });
});
