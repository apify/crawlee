import type { BatchAddRequestsResult, Dictionary } from '@crawlee/types';

import { Configuration } from '../configuration';
import { EventType } from '../events';
import type { Request, Source } from '../request';
import { checkStorageAccess } from './access_checking';
import type {
    RequestProviderOptions,
    RequestQueueOperationInfo,
    RequestQueueOperationOptions,
    RequestsLike,
} from './request_provider';
import { RequestProvider } from './request_provider';
import { getRequestId } from './utils';

// Double the limit of RequestQueue v1 (1_000_000) as we also store keyed by request.id, not just from uniqueKey
const MAX_CACHED_REQUESTS = 2_000_000;

/**
 * This number must be large enough so that processing of all these requests cannot be done in
 * a time lower than expected maximum latency of DynamoDB, but low enough not to waste too much memory.
 * @internal
 */
const RECENTLY_HANDLED_CACHE_SIZE = 1000;

const LIST_AND_LOCK_HEAD_LIMIT = 25;

/**
 * A buffered head lock may be prolonged for at most this many lock periods after
 * it was first acquired, after which it is released so other clients can pick it
 * up. Without the cap a single slow consumer would hold the whole buffered head
 * forever while the rest of the pool idles. Matches the per-call lease cap of
 * `2 * lockSecs` used by the storage clients.
 * @internal
 */
const BUFFERED_LOCK_LEASE_LIMIT = 2;

const QUEUE_HEAD_REFILL_THRESHOLD = 1;

const MAX_TIMEOUT_MS = 2 ** 31 - 1;

const TRANSIENT_ERROR_CODES = new Set([
    'ELOCKED',
    'ECONNABORTED',
    'ETIMEDOUT',
    'ECONNRESET',
    'ECONNREFUSED',
    'EAI_AGAIN',
    'ENOTFOUND',
    'EPIPE',
]);

function isTransientStorageError(err: any): boolean {
    return (
        TRANSIENT_ERROR_CODES.has(err?.code) ||
        err?.name === 'TimeoutError' ||
        err?.name === 'InvalidResponseBodyError' ||
        (err?.statusCode === undefined && Boolean(err?.request && err?.config)) ||
        (typeof err?.statusCode === 'number' && (err.statusCode === 429 || err.statusCode >= 500))
    );
}

function isLockLostError(err: any): boolean {
    const type = typeof err?.type === 'string' ? err.type : '';
    if (type === 'request-not-locked' || type === 'lock-lost') {
        return true;
    }

    const message = typeof err?.message === 'string' ? err.message : '';
    return /locked by another client|is not locked|lost lock|handled by another client/i.test(message);
}

type ProlongLockOutcome = { status: 'ok'; clientExpiresAt: number } | { status: 'transient' } | { status: 'lost' };

type HydrateRequestOutcome<T extends Dictionary = Dictionary> =
    | { status: 'ok'; request: Request<T> }
    | { status: 'transient'; clientExpiresAt?: number }
    | { status: 'lost' };

/**
 * Represents a queue of URLs to crawl, which is used for deep crawling of websites
 * where you start with several URLs and then recursively
 * follow links to other pages. The data structure supports both breadth-first and depth-first crawling orders.
 *
 * Each URL is represented using an instance of the {@apilink Request} class.
 * The queue can only contain unique URLs. More precisely, it can only contain {@apilink Request} instances
 * with distinct `uniqueKey` properties. By default, `uniqueKey` is generated from the URL, but it can also be overridden.
 * To add a single URL multiple times to the queue,
 * corresponding {@apilink Request} objects will need to have different `uniqueKey` properties.
 *
 * Do not instantiate this class directly, use the {@apilink RequestQueue.open} function instead.
 *
 * `RequestQueue` is used by {@apilink BasicCrawler}, {@apilink CheerioCrawler}, {@apilink PuppeteerCrawler}
 * and {@apilink PlaywrightCrawler} as a source of URLs to crawl.
 * Unlike {@apilink RequestList}, `RequestQueue` supports dynamic adding and removing of requests.
 * On the other hand, the queue is not optimized for operations that add or remove a large number of URLs in a batch.
 *
 * **Example usage:**
 *
 * ```javascript
 * // Open the default request queue associated with the crawler run
 * const queue = await RequestQueue.open();
 *
 * // Open a named request queue
 * const queueWithName = await RequestQueue.open('some-name');
 *
 * // Enqueue few requests
 * await queue.addRequest({ url: 'http://example.com/aaa' });
 * await queue.addRequest({ url: 'http://example.com/bbb' });
 * await queue.addRequest({ url: 'http://example.com/foo/bar' }, { forefront: true });
 * ```
 * @category Sources
 */
export class RequestQueue extends RequestProvider {
    private listHeadAndLockPromise: Promise<void> | null = null;
    private prolongHeadLocksPromise: Promise<void> | null = null;
    private inFlightHydrations = new Set<Promise<unknown>>();
    private prolongHeadLocksTimeout?: NodeJS.Timeout;
    private queueHeadLocksExpiresAt = new Map<string, number>();
    /** When each buffered head lock was originally acquired (client clock), used to cap its lease. */
    private queueHeadLocksAcquiredAt = new Map<string, number>();
    private isDropped = false;
    private queueHasLockedRequests: boolean | undefined = undefined;
    private shouldCheckForForefrontRequests = false;
    private dequeuedRequestCount = 0;

    constructor(options: RequestProviderOptions, config = Configuration.getGlobalConfig()) {
        super(
            {
                ...options,
                logPrefix: 'RequestQueue2',
                recentlyHandledRequestsMaxSize: RECENTLY_HANDLED_CACHE_SIZE,
                requestCacheMaxSize: MAX_CACHED_REQUESTS,
            },
            config,
        );

        const eventManager = config.getEventManager();

        eventManager.on(EventType.MIGRATING, async () => {
            await this._clearPossibleLocks();
        });

        eventManager.on(EventType.ABORTING, async () => {
            await this._clearPossibleLocks();
        });
    }

    /**
     * Caches information about request to beware of unneeded addRequest() calls.
     */
    protected override _cacheRequest(cacheKey: string, queueOperationInfo: RequestQueueOperationInfo): void {
        super._cacheRequest(cacheKey, queueOperationInfo);

        this.requestCache.remove(queueOperationInfo.requestId);

        this.requestCache.add(queueOperationInfo.requestId, {
            id: queueOperationInfo.requestId,
            isHandled: queueOperationInfo.wasAlreadyHandled,
            uniqueKey: queueOperationInfo.uniqueKey,
            forefront: queueOperationInfo.forefront,
            hydrated: null,
            lockExpiresAt: null,
        });
    }

    /**
     * @inheritDoc
     */
    override async addRequest(
        requestLike: Source,
        options: RequestQueueOperationOptions = {},
    ): Promise<RequestQueueOperationInfo> {
        const result = await super.addRequest(requestLike, options);
        if (!result.wasAlreadyPresent && options.forefront) {
            this.shouldCheckForForefrontRequests = true;
        }
        return result;
    }

    /**
     * @inheritDoc
     */
    override async addRequests(
        requestsLike: RequestsLike,
        options: RequestQueueOperationOptions = {},
    ): Promise<BatchAddRequestsResult> {
        const result = await super.addRequests(requestsLike, options);
        for (const request of result.processedRequests) {
            if (!request.wasAlreadyPresent && options.forefront) {
                this.shouldCheckForForefrontRequests = true;
                break;
            }
        }
        return result;
    }

    /**
     * @inheritDoc
     */
    override async fetchNextRequest<T extends Dictionary = Dictionary>(): Promise<Request<T> | null> {
        checkStorageAccess();

        if (this.queuePausedForMigration || this.isDropped) {
            return null;
        }

        this.lastActivity = new Date();

        const startedWithBufferedHead = this.queueHeadIds.length() > QUEUE_HEAD_REFILL_THRESHOLD;
        await this.ensureHeadIsNonEmpty();
        let canRefillOnce = startedWithBufferedHead;

        while (!this.queuePausedForMigration && !this.isDropped) {
            if (this.queueHeadIds.length() === 0 && canRefillOnce) {
                canRefillOnce = false;
                await this.ensureHeadIsNonEmpty();
            }

            const nextRequestId = this.queueHeadIds.removeFirst();

            // We are likely done at this point.
            if (!nextRequestId) {
                return null;
            }

            const previousExpiresAt = this.queueHeadLocksExpiresAt.get(nextRequestId);
            const previousAcquiredAt = this.queueHeadLocksAcquiredAt.get(nextRequestId);
            this.queueHeadLocksExpiresAt.delete(nextRequestId);
            this.queueHeadLocksAcquiredAt.delete(nextRequestId);
            if (this.queueHeadIds.length() === 0) {
                this._clearProlongHeadLocksTimeout();
            }

            const hydratePromise = this.getOrHydrateRequest<T>(nextRequestId);
            this.inFlightHydrations.add(hydratePromise);
            let outcome: HydrateRequestOutcome<T>;
            try {
                outcome = await hydratePromise;
            } finally {
                this.inFlightHydrations.delete(hydratePromise);
            }

            if (this.isDropped) {
                return null;
            }

            if (this.queuePausedForMigration) {
                if (outcome.status !== 'lost') {
                    await this.giveUpLock(nextRequestId);
                }
                return null;
            }

            if (outcome.status === 'transient') {
                // Re-buffer at the front and back off rather than draining and orphan-locking the queue
                this.queueHeadIds.add(nextRequestId, nextRequestId, true);
                const expiresAt = outcome.clientExpiresAt ?? previousExpiresAt;
                if (expiresAt !== undefined) {
                    this.queueHeadLocksExpiresAt.set(nextRequestId, expiresAt);
                }
                // Preserve original acquisition time so the lease cap still applies
                if (previousAcquiredAt !== undefined) {
                    this.queueHeadLocksAcquiredAt.set(nextRequestId, previousAcquiredAt);
                }
                this._scheduleProlongHeadLocks(true);
                return null;
            }

            if (outcome.status === 'lost') {
                this.log.debug(
                    'Cannot find a request from the beginning of queue or lost lock, will be retried later',
                    {
                        nextRequestId,
                    },
                );

                continue;
            }

            const { request } = outcome;

            // Queue head index is behind the main table and the underlying request was already handled by another client
            if (request.handledAt) {
                this.log.debug('Request fetched from the beginning of queue was already handled', { nextRequestId });
                const cachedEntry = this.requestCache.get(nextRequestId);
                if (cachedEntry) {
                    cachedEntry.isHandled = true;
                }
                await this.giveUpLock(nextRequestId, request.uniqueKey);
                continue;
            }

            this.dequeuedRequestCount += 1;

            return request;
        }

        return null;
    }

    /**
     * @inheritDoc
     */
    override async markRequestHandled(request: Request): Promise<RequestQueueOperationInfo | null> {
        try {
            const result = await super.markRequestHandled(request);
            this.dequeuedRequestCount = Math.max(0, this.dequeuedRequestCount - 1);
            if (request.id) {
                this.queueHeadLocksExpiresAt.delete(request.id);
                this.queueHeadLocksAcquiredAt.delete(request.id);
            }
            if (this.queueHeadIds.length() === 0) {
                this._clearProlongHeadLocksTimeout();
            }
            return result;
        } catch (err) {
            if (isLockLostError(err)) {
                this.dequeuedRequestCount = Math.max(0, this.dequeuedRequestCount - 1);
                if (request.id) {
                    this.queueHeadIds.remove(request.id);
                    this.queueHeadLocksExpiresAt.delete(request.id);
                    this.queueHeadLocksAcquiredAt.delete(request.id);
                }
                if (this.queueHeadIds.length() === 0) {
                    this._clearProlongHeadLocksTimeout();
                }
                this.log.warning(`Failed to mark request ${request.id} as handled because its lock was lost`, { err });
                return null;
            }
            throw err;
        }
    }

    /**
     * @inheritDoc
     */
    override async isFinished(): Promise<boolean> {
        // We are not finished if we're still adding new requests in the background
        if (this.inProgressRequestBatchCount > 0) {
            return false;
        }

        // Refresh buffered locks first so expired/stolen entries don't keep isFinished() false forever
        if (this.queueHeadIds.length() > 0) {
            await this._prolongHeadLocks();
        }

        // If the local queue head is non-empty, we don't need to query the "upstream" queue to know we are not finished yet
        if (this.queueHeadIds.length() > 0) {
            return false;
        }

        // Local queue head is empty - try to fetch and lock more requests
        await this.ensureHeadIsNonEmpty();

        // We managed to lock something - we are not finished
        if (this.queueHeadIds.length() > 0) {
            return false;
        }

        // We could not lock any new requests - decide based on whether the queue contains requests locked by another client
        if (this.queueHasLockedRequests !== undefined) {
            // The `% 25` was absolutely arbitrarily picked. It's just to not spam the logs too much.
            if (
                this.queueHasLockedRequests &&
                this.dequeuedRequestCount === 0 &&
                ++this.isFinishedCalledWhileHeadWasNotEmpty % 25 === 0
            ) {
                this.log.info('The queue still contains requests locked by another client');
            }

            return !this.queueHasLockedRequests;
        }

        // The following is a legacy algorithm for checking if the queue is finished. It is used only for request queue clients that do not provide the `queueHasLockedRequests` flag.

        const currentHead = await this.client.listHead({ limit: 2 });

        if (currentHead.items.length === 0) {
            return true;
        }

        // Give users some more concrete info as to why their crawlers seem to be "hanging" doing nothing while we're waiting because the queue is technically
        // not empty. We decided that a queue with elements in its head but that are also locked shouldn't return true in this function.
        // If that ever changes, this function might need a rewrite
        // The `% 25` was absolutely arbitrarily picked. It's just to not spam the logs too much. This is also a very specific path that most crawlers shouldn't hit
        if (++this.isFinishedCalledWhileHeadWasNotEmpty % 25 === 0) {
            const requests = await Promise.all(currentHead.items.map(async (item) => this.client.getRequest(item.id)));

            this.log.info(
                `Queue head still returned requests that need to be processed (or that are locked by other clients)`,
                {
                    requests: requests
                        .map((r) => {
                            if (!r) {
                                return null;
                            }

                            return {
                                id: r.id,
                                lockExpiresAt: r.lockExpiresAt,
                                lockedBy: r.lockByClient,
                            };
                        })
                        .filter(Boolean),
                    clientKey: this.clientKey,
                },
            );
        } else {
            this.log.debug(
                'Queue head still returned requests that need to be processed (or that are locked by other clients)',
                {
                    requestIds: currentHead.items.map((item) => item.id),
                },
            );
        }

        return false;
    }

    /**
     * @inheritDoc
     */
    override async reclaimRequest(
        ...args: Parameters<RequestProvider['reclaimRequest']>
    ): ReturnType<RequestProvider['reclaimRequest']> {
        const [request, options] = args;

        let res: Awaited<ReturnType<RequestProvider['reclaimRequest']>>;
        try {
            res = await super.reclaimRequest(...args);
        } catch (err) {
            if (isLockLostError(err)) {
                if (request?.id) {
                    this.queueHeadIds.remove(request.id);
                    this.queueHeadLocksExpiresAt.delete(request.id);
                    this.queueHeadLocksAcquiredAt.delete(request.id);
                    if (this.queueHeadIds.length() === 0) {
                        this._clearProlongHeadLocksTimeout();
                    }
                }
                this.log.warning(`Failed to reclaim request ${request?.id} because its lock was lost`, { err });
                return null;
            }
            throw err;
        }

        if (res) {
            if (request.id) {
                this.queueHeadIds.remove(request.id);
                this.queueHeadLocksExpiresAt.delete(request.id);
                this.queueHeadLocksAcquiredAt.delete(request.id);
                if (this.queueHeadIds.length() === 0) {
                    this._clearProlongHeadLocksTimeout();
                }
            }

            if (options?.forefront) {
                this.shouldCheckForForefrontRequests = true;
            }

            // Try to delete the request lock if possible
            try {
                await this.client.deleteRequestLock(request.id!, { forefront: options?.forefront ?? false });
            } catch (err) {
                this.log.debug(`Failed to delete request lock for request ${request.id}`, { err });
            }
        }

        return res;
    }

    override async drop(): Promise<void> {
        checkStorageAccess();

        this.isDropped = true;
        this._clearProlongHeadLocksTimeout();
        while (this.listHeadAndLockPromise || this.prolongHeadLocksPromise || this.inFlightHydrations.size > 0) {
            await Promise.allSettled([
                this.listHeadAndLockPromise,
                this.prolongHeadLocksPromise,
                ...this.inFlightHydrations,
            ]);
        }
        this.queueHeadIds.clear();
        this.queueHeadLocksExpiresAt.clear();
        this.queueHeadLocksAcquiredAt.clear();

        await super.drop();
    }

    protected async ensureHeadIsNonEmpty() {
        checkStorageAccess();

        // Stop fetching if we are paused for migration or dropped
        if (this.queuePausedForMigration || this.isDropped) {
            return;
        }

        // Prolong buffered head locks approaching expiry and evict any whose lock was already lost
        await this._prolongHeadLocks();

        if (this.queuePausedForMigration || this.isDropped) {
            return;
        }

        // We want to fetch ahead of time to minimize dead time
        // If we need to check for newly added forefront requests, we do it even if we already have some locked requests
        if (this.queueHeadIds.length() > QUEUE_HEAD_REFILL_THRESHOLD && !this.shouldCheckForForefrontRequests) {
            return;
        }

        this.listHeadAndLockPromise ??= this._listHeadAndLock().finally(() => {
            this.listHeadAndLockPromise = null;
        });

        await this.listHeadAndLockPromise;
    }

    private _clearProlongHeadLocksTimeout() {
        if (this.prolongHeadLocksTimeout) {
            clearTimeout(this.prolongHeadLocksTimeout);
            this.prolongHeadLocksTimeout = undefined;
        }
    }

    private _scheduleProlongHeadLocks(retryTransient = false) {
        this._clearProlongHeadLocksTimeout();

        if (
            this.isDropped ||
            this.queuePausedForMigration ||
            this.queueHeadIds.length() === 0 ||
            this.queueHeadLocksExpiresAt.size === 0 ||
            !Number.isFinite(this.requestLockSecs) ||
            this.requestLockSecs <= 0
        ) {
            return;
        }

        const now = Date.now();
        const halfLockMs = (this.requestLockSecs * 1000) / 2;
        const minExpiresAt = Math.min(...this.queueHeadLocksExpiresAt.values());
        const rawDelayMs = retryTransient
            ? Math.min(5_000, Math.floor(Math.max(0, minExpiresAt - now) / 2))
            : minExpiresAt - halfLockMs - now;
        const delayMs = Math.min(MAX_TIMEOUT_MS, Math.max(50, rawDelayMs));

        this.prolongHeadLocksTimeout = setTimeout(() => {
            this.prolongHeadLocksTimeout = undefined;
            void this._prolongHeadLocks();
        }, delayMs).unref();
    }

    private async _prolongHeadLocks(): Promise<void> {
        if (this.isDropped || this.queuePausedForMigration || this.queueHeadIds.length() === 0) {
            this._clearProlongHeadLocksTimeout();
            return;
        }

        this.prolongHeadLocksPromise ??= this._doProlongHeadLocks().finally(() => {
            this.prolongHeadLocksPromise = null;
        });

        await this.prolongHeadLocksPromise;
    }

    private async _doProlongHeadLocks(): Promise<void> {
        if (!Number.isFinite(this.requestLockSecs) || this.requestLockSecs <= 0) {
            return;
        }

        const now = Date.now();
        const halfLockMs = (this.requestLockSecs * 1000) / 2;
        const maxLeaseMs = BUFFERED_LOCK_LEASE_LIMIT * this.requestLockSecs * 1000;
        const idsToProlong: string[] = [];

        for (const [id, expiresAt] of this.queueHeadLocksExpiresAt) {
            if (!this.queueHeadIds.get(id)) {
                this.queueHeadLocksExpiresAt.delete(id);
                this.queueHeadLocksAcquiredAt.delete(id);
                continue;
            }

            // Do not prolong buffered locks forever - a slow consumer would otherwise sit on the
            // whole head while other clients idle with `queueHasLockedRequests`. Release the lock
            // and remove from buffer so other consumers can pick it up immediately.
            const acquiredAt = this.queueHeadLocksAcquiredAt.get(id);
            if (acquiredAt !== undefined && now - acquiredAt >= maxLeaseMs) {
                this.queueHeadIds.remove(id);
                this.queueHeadLocksExpiresAt.delete(id);
                this.queueHeadLocksAcquiredAt.delete(id);
                await this.giveUpLock(id);
                continue;
            }

            if (expiresAt - now <= halfLockMs) {
                idsToProlong.push(id);
            }
        }

        let hadTransientFailure = false;

        if (idsToProlong.length > 0) {
            await Promise.all(
                idsToProlong.map(async (id) => {
                    if (this.isDropped || this.queuePausedForMigration || !this.queueHeadIds.get(id)) {
                        return;
                    }

                    const outcome = await this._prolongRequestLock(id);

                    if (!this.queueHeadIds.get(id)) {
                        this.queueHeadLocksExpiresAt.delete(id);
                        return;
                    }

                    if (outcome.status === 'ok') {
                        this.queueHeadLocksExpiresAt.set(id, outcome.clientExpiresAt);

                        const cachedEntry = this.requestCache.get(id);
                        if (cachedEntry) {
                            cachedEntry.lockExpiresAt = outcome.clientExpiresAt;
                        }
                        return;
                    }

                    const currentExpiresAt = this.queueHeadLocksExpiresAt.get(id) ?? 0;
                    if (outcome.status === 'transient' && currentExpiresAt > Date.now()) {
                        hadTransientFailure = true;
                        return;
                    }

                    this.queueHeadIds.remove(id);
                    this.queueHeadLocksExpiresAt.delete(id);
                    this.queueHeadLocksAcquiredAt.delete(id);
                }),
            );
        }

        this._scheduleProlongHeadLocks(hadTransientFailure);
    }

    private async giveUpLock(id?: string, uniqueKey?: string) {
        if (id === undefined) {
            return;
        }

        try {
            await this.client.deleteRequestLock(id);
        } catch {
            this.log.debug('Failed to delete request lock', { id, uniqueKey });
        }
    }

    private async _listHeadAndLock(): Promise<void> {
        // Make a copy so that we can clear the flag only if the whole method executes after the flag was set
        // (i.e, it was not set in the middle of the execution of the method)
        const shouldCheckForForefrontRequests = this.shouldCheckForForefrontRequests;
        const lockStartedAt = Date.now();

        // NOTE: in theory, if we're not checking for forefront requests, we could fetch just enough requests to fill the local queue head to the limit.
        // We chose not to do this because 1. it's simpler and 2. the queue is being processed while we're fetching and we want to avoid underruns.
        // If we are checking for forefront requests, we need to fetch enough requests to be sure that we won't miss any new forefront ones.
        const headData = await this.client.listAndLockHead({
            limit: LIST_AND_LOCK_HEAD_LIMIT,
            lockSecs: this.requestLockSecs,
        });

        if (this.isDropped) {
            return;
        }

        if (this.queuePausedForMigration) {
            await Promise.all(headData.items.map(async ({ id, uniqueKey }) => this.giveUpLock(id, uniqueKey)));
            return;
        }

        const defaultLockExpiresAt = lockStartedAt + this.requestLockSecs * 1000;

        this.queueHasLockedRequests = headData.queueHasLockedRequests;

        const headIdBuffer = [];
        const forefrontHeadIdBuffer = [];

        // Go through the fetched requests, ensure they are cached locally and sort them into normal and forefront groups
        for (const { id, uniqueKey } of headData.items) {
            if (!id || !uniqueKey) {
                this.log.warning(
                    `Skipping request from queue head as it's invalid. Please report this with the provided metadata!`,
                    {
                        id,
                        uniqueKey,
                    },
                );

                // Remove the lock from the request for now, so that it can be picked up later
                // This may/may not succeed, but that's fine
                await this.giveUpLock(id, uniqueKey);
                continue;
            }

            // If we remember that we added the request ourselves and we added it to the forefront,
            // we will put it to the beginning of the local queue head to preserve the expected order.
            // If we do not remember that, we will enqueue it normally.
            const forefront = this.requestCache.get(getRequestId(uniqueKey))?.forefront ?? false;
            if (forefront) {
                forefrontHeadIdBuffer.unshift(id);
            } else {
                headIdBuffer.push(id);
            }

            // Ensure that the request is cached locally
            this._cacheRequest(getRequestId(uniqueKey), {
                requestId: id,
                uniqueKey,
                wasAlreadyPresent: true,
                wasAlreadyHandled: false,
                forefront,
            });
        }

        // Insert the newly fetched requests into the local queue head
        for (const id of headIdBuffer) {
            this.queueHeadIds.add(id, id, false);
            this.queueHeadLocksExpiresAt.set(id, defaultLockExpiresAt);
            this.queueHeadLocksAcquiredAt.set(id, lockStartedAt);
        }

        for (const id of forefrontHeadIdBuffer) {
            this.queueHeadIds.add(id, id, true);
            this.queueHeadLocksExpiresAt.set(id, defaultLockExpiresAt);
            this.queueHeadLocksAcquiredAt.set(id, lockStartedAt);
        }

        // Unlock and forget requests that would make the local queue head grow over the limit
        const toUnlock = [];
        const limit = shouldCheckForForefrontRequests
            ? LIST_AND_LOCK_HEAD_LIMIT // we may have received up to LIST_AND_LOCK_HEAD_LIMIT newly added forefront requests - we need to make sure that anything we already had in the queue gets unlocked
            : LIST_AND_LOCK_HEAD_LIMIT + QUEUE_HEAD_REFILL_THRESHOLD; // we tolerate up to QUEUE_HEAD_REFILL_THRESHOLD additional requests to avoid frequent, yet unnecessary unlocks
        while (this.queueHeadIds.length() > limit) {
            const removedId = this.queueHeadIds.removeLast()!;
            this.queueHeadLocksExpiresAt.delete(removedId);
            this.queueHeadLocksAcquiredAt.delete(removedId);
            toUnlock.push(removedId);
        }

        if (toUnlock.length > 0) {
            await Promise.all(toUnlock.map(async (id) => await this.giveUpLock(id)));
        }

        // We went through the whole procedure after `this.shouldCheckForForefrontRequests` was set -> we can clear the flag now
        if (shouldCheckForForefrontRequests) {
            this.shouldCheckForForefrontRequests = false;
        }

        this._scheduleProlongHeadLocks();
    }

    private async getOrHydrateRequest<T extends Dictionary = Dictionary>(
        requestId: string,
    ): Promise<HydrateRequestOutcome<T>> {
        checkStorageAccess();

        const cachedEntry = this.requestCache.get(requestId);

        if (!cachedEntry) {
            // 2.1. Attempt to prolong the request lock to see if we still own the request
            const prolongResult = await this._prolongRequestLock(requestId);

            if (prolongResult.status !== 'ok') {
                return { status: prolongResult.status };
            }

            // 2.1.1. If successful, hydrate the request and return it
            let hydratedRequest: Request<T> | null;
            try {
                hydratedRequest = await this.getRequest<T>(requestId);
            } catch (err) {
                if (isTransientStorageError(err)) {
                    return { status: 'transient', clientExpiresAt: prolongResult.clientExpiresAt };
                }
                throw err;
            }

            // Queue head index is ahead of the main table and the request is not present in the main table yet (i.e. getRequest() returned null).
            if (!hydratedRequest) {
                // Remove the lock from the request for now, so that it can be picked up later
                // This may/may not succeed, but that's fine
                try {
                    await this.client.deleteRequestLock(requestId);
                } catch {
                    // Ignore
                }

                return { status: 'lost' };
            }

            this.requestCache.add(requestId, {
                id: requestId,
                uniqueKey: hydratedRequest.uniqueKey,
                hydrated: hydratedRequest,
                isHandled: hydratedRequest.handledAt !== null,
                lockExpiresAt: prolongResult.clientExpiresAt,
                forefront: false,
            });

            return { status: 'ok', request: hydratedRequest };
        }

        // Ensure the dequeued request holds a fresh requestLockSecs lock unless _prolongHeadLocks() just prolonged it
        const minFreshLockExpiresAt =
            Date.now() + this.requestLockSecs * 1000 - Math.min(1000, this.requestLockSecs * 250);

        if (!cachedEntry.lockExpiresAt || cachedEntry.lockExpiresAt < minFreshLockExpiresAt) {
            const prolonged = await this._prolongRequestLock(cachedEntry.id);

            if (prolonged.status !== 'ok') {
                return { status: prolonged.status };
            }

            cachedEntry.lockExpiresAt = prolonged.clientExpiresAt;
        }

        // 1.1. If already hydrated, return it
        if (cachedEntry.hydrated) {
            return { status: 'ok', request: cachedEntry.hydrated as Request<T> };
        }

        // 1.2. Otherwise hydrate and return it
        // This might still return null if the queue head is inconsistent with the main queue table.
        let hydratedRequest: Request<T> | null;
        try {
            hydratedRequest = await this.getRequest<T>(cachedEntry.id);
        } catch (err) {
            if (isTransientStorageError(err)) {
                return { status: 'transient', clientExpiresAt: cachedEntry.lockExpiresAt ?? undefined };
            }
            throw err;
        }

        cachedEntry.hydrated = hydratedRequest;

        // Queue head index is ahead of the main table and the request is not present in the main table yet (i.e. getRequest() returned null).
        if (!hydratedRequest) {
            // Remove the lock from the request for now, so that it can be picked up later
            // This may/may not succeed, but that's fine
            try {
                await this.client.deleteRequestLock(cachedEntry.id);
            } catch {
                // Ignore
            }

            return { status: 'lost' };
        }

        return { status: 'ok', request: hydratedRequest };
    }

    private async _prolongRequestLock(requestId: string): Promise<ProlongLockOutcome> {
        const startedAt = Date.now();
        try {
            await this.client.prolongRequestLock(requestId, { lockSecs: this.requestLockSecs });
            return {
                status: 'ok',
                clientExpiresAt: startedAt + this.requestLockSecs * 1000,
            };
        } catch (err: any) {
            // Most likely we do not own the lock anymore
            this.log.warning(
                `Failed to prolong lock for cached request ${requestId}, either lost the lock or the request was already handled\n`,
                {
                    err,
                },
            );

            return { status: isTransientStorageError(err) ? 'transient' : 'lost' };
        }
    }

    protected override _reset() {
        this._clearProlongHeadLocksTimeout();
        super._reset();
        this.isDropped = false;
        this.listHeadAndLockPromise = null;
        this.prolongHeadLocksPromise = null;
        this.queueHeadLocksExpiresAt.clear();
        this.queueHasLockedRequests = undefined;
    }

    protected override _maybeAddRequestToQueueHead() {
        // Do nothing for request queue v2, as we are only able to lock requests when listing the head
    }

    protected async _clearPossibleLocks() {
        this.queuePausedForMigration = true;
        this._clearProlongHeadLocksTimeout();
        while (this.listHeadAndLockPromise || this.prolongHeadLocksPromise || this.inFlightHydrations.size > 0) {
            await Promise.allSettled([
                this.listHeadAndLockPromise,
                this.prolongHeadLocksPromise,
                ...this.inFlightHydrations,
            ]);
        }

        let requestId: string | null;

        while ((requestId = this.queueHeadIds.removeFirst()) !== null) {
            this.queueHeadLocksExpiresAt.delete(requestId);
            try {
                await this.client.deleteRequestLock(requestId);
            } catch {
                // We don't have the lock, or the request was never locked. Either way it's fine
            }
        }
    }

    /**
     * @inheritDoc
     */
    static override async open(...args: Parameters<typeof RequestProvider.open>): Promise<RequestQueue> {
        return super.open(...args) as Promise<RequestQueue>;
    }
}
