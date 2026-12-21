import { MemoryStorage } from '@crawlee/memory-storage';
import type { ListAndLockHeadResult } from '@crawlee/types';
import { RequestQueueV2 } from 'crawlee';
import type { MockInstance } from 'vitest';

const storage = new MemoryStorage({ persistStorage: false, writeMetadata: false });

async function makeQueue(name: string, numOfRequestsToAdd = 0) {
    const queueData = await storage.requestQueues().getOrCreate(name);

    const queue = new RequestQueueV2({ id: queueData.id, client: storage });

    if (numOfRequestsToAdd) {
        await queue.addRequests(
            Array.from({ length: numOfRequestsToAdd }, (_, i) => ({ url: 'https://example.com', uniqueKey: `${i}` })),
        );
    }

    return queue;
}

vitest.setConfig({ restoreMocks: false });

describe('RequestQueueV2#isFinished should use listHead instead of listAndLock', () => {
    let queue: RequestQueueV2;
    let clientListHeadSpy: MockInstance<typeof queue.client.listHead>;

    beforeAll(async () => {
        queue = await makeQueue('is-finished', 2);
        clientListHeadSpy = vitest.spyOn(queue.client, 'listHead');
    });

    test('should return false if there are still requests in the queue', async () => {
        expect(await queue.isFinished()).toBe(false);
    });

    test('should return false even if all requests are locked', async () => {
        queue.client.listAndLockHead = async (options) => ({
            lockSecs: options.lockSecs,
            queueModifiedAt: new Date(),
            limit: 10,
            items: [],
            queueHasLockedRequests: true,
        });

        expect(await queue.isFinished()).toBe(false);
        expect(clientListHeadSpy).not.toHaveBeenCalled();
    });
});

describe('RequestQueueV2#isFinished should return true once locked requests are handled', () => {
    let queue: RequestQueueV2;
    let clientListHeadSpy: MockInstance<typeof queue.client.listHead>;
    let listHeadCallCount = 0;
    let clientListAndLockHeadSpy: MockInstance<typeof queue.client.listAndLockHead>;
    let lockResult: ListAndLockHeadResult;

    beforeAll(async () => {
        queue = await makeQueue('is-finished-locked', 1);
        clientListHeadSpy = vitest.spyOn(queue.client, 'listHead');
        clientListAndLockHeadSpy = vitest.spyOn(queue.client, 'listAndLockHead');

        lockResult = await queue.client.listAndLockHead({ lockSecs: 60 });
        // eslint-disable-next-line dot-notation
        queue['queueHeadIds'].add(lockResult.items[0].id, lockResult.items[0].id);
    });

    test('should return true once locked requests are handled', async () => {
        // Check that, when locked request isn't handled yet, it returns false
        expect(await queue.isFinished()).toBe(false);

        // Mark the locked request as handled
        await queue.markRequestHandled((await queue.getRequest(lockResult.items[0].id))!);

        // Check that, when locked request is handled, it returns true
        expect(await queue.isFinished()).toBe(true);
        expect(clientListHeadSpy).toHaveBeenCalledWith({ limit: 2 });
        expect(clientListHeadSpy).toHaveBeenCalledTimes(++listHeadCallCount);
        // One time
        expect(clientListAndLockHeadSpy).toHaveBeenCalled();
    });
});

describe('RequestQueueV2#fetchNextRequest should use locking API', () => {
    let queue: RequestQueueV2;
    let clientListHeadSpy: MockInstance<typeof queue.client.listHead>;
    let clientListAndLockHeadSpy: MockInstance<typeof queue.client.listAndLockHead>;
    let clientProlongLockSpy: MockInstance<typeof queue.client.prolongRequestLock>;
    let listAndLockHeadCallCount = 0;

    beforeAll(async () => {
        queue = await makeQueue('fetch-next-request', 1);
        clientListHeadSpy = vitest.spyOn(queue.client, 'listHead');
        clientListAndLockHeadSpy = vitest.spyOn(queue.client, 'listAndLockHead');
        clientProlongLockSpy = vitest.spyOn(queue.client, 'prolongRequestLock');
    });

    test('should return the first request', async () => {
        expect(await queue.fetchNextRequest()).not.toBe(null);

        // Check that it uses the locking API
        expect(clientListAndLockHeadSpy).toHaveBeenCalledTimes(++listAndLockHeadCallCount);
        expect(clientListHeadSpy).not.toHaveBeenCalled();

        // Check that the lock is prolonged too
        expect(clientProlongLockSpy).toHaveBeenCalled();
    });

    test('should return null when all requests are locked', async () => {
        expect(await queue.fetchNextRequest()).toBe(null);

        expect(clientListAndLockHeadSpy).toHaveBeenCalledTimes(++listAndLockHeadCallCount);
        expect(clientListHeadSpy).not.toHaveBeenCalled();
    });
});

describe('RequestQueueV2#isEmpty should return true even if isFinished returns false due to locked requests', () => {
    let queue: RequestQueueV2;
    let lockResult: ListAndLockHeadResult;

    beforeAll(async () => {
        queue = await makeQueue('is-empty-vs-is-finished', 1);
        lockResult = await queue.client.listAndLockHead({ lockSecs: 60 });
    });

    test('should return true when isFinished returns false', async () => {
        expect(await queue.isEmpty()).toBe(true);
        expect(await queue.isFinished()).toBe(false);
    });

    test('should return true when isFinished returns true', async () => {
        await queue.markRequestHandled((await queue.getRequest(lockResult.items[0].id))!);

        expect(await queue.isEmpty()).toBe(true);
        expect(await queue.isFinished()).toBe(true);
    });
});

describe('RequestQueueV2 head lock prolongation and lost lock handling (#2849)', () => {
    afterEach(() => {
        vitest.useRealTimers();
    });

    test('keeps buffered head request locks alive across slow sequential handlers', async () => {
        vitest.useFakeTimers();

        const localStorage = new MemoryStorage({ persistStorage: false, writeMetadata: false });
        const queueInfo = await localStorage.requestQueues().getOrCreate('prolong-buffered-head');

        const consumer1 = new RequestQueueV2({ id: queueInfo.id, client: localStorage });
        const consumer2 = new RequestQueueV2({ id: queueInfo.id, client: localStorage });
        consumer1.requestLockSecs = 60;
        consumer2.requestLockSecs = 60;

        await consumer1.addRequests(
            Array.from({ length: 5 }, (_, i) => ({ url: `https://example.com/${i}`, uniqueKey: `${i}` })),
        );

        const handledByConsumer1: string[] = [];

        // First fetch locks all 5 requests into consumer1's local queueHeadIds for 60s.
        const first = await consumer1.fetchNextRequest();
        expect(first).not.toBeNull();

        // Each request takes 20s -> after 3 requests (60s), buffered items 3 & 4 would have expired without prolongation.
        await vitest.advanceTimersByTimeAsync(20_000);
        await consumer1.markRequestHandled(first!);
        handledByConsumer1.push(first!.uniqueKey);

        const second = await consumer1.fetchNextRequest();
        expect(second).not.toBeNull();
        await vitest.advanceTimersByTimeAsync(20_000);
        await consumer1.markRequestHandled(second!);
        handledByConsumer1.push(second!.uniqueKey);

        const third = await consumer1.fetchNextRequest();
        expect(third).not.toBeNull();
        await vitest.advanceTimersByTimeAsync(25_000);

        // 65s have elapsed since initial listAndLockHead(60s), but consumer1 is still active:
        // consumer2 must not be able to steal consumer1's buffered requests.
        expect(await consumer2.fetchNextRequest()).toBeNull();

        await consumer1.markRequestHandled(third!);
        handledByConsumer1.push(third!.uniqueKey);

        const fourth = await consumer1.fetchNextRequest();
        expect(fourth).not.toBeNull();
        await consumer1.markRequestHandled(fourth!);
        handledByConsumer1.push(fourth!.uniqueKey);

        const fifth = await consumer1.fetchNextRequest();
        expect(fifth).not.toBeNull();
        await consumer1.markRequestHandled(fifth!);
        handledByConsumer1.push(fifth!.uniqueKey);

        expect(handledByConsumer1.sort()).toEqual(['0', '1', '2', '3', '4']);
        expect(await consumer1.isFinished()).toBe(true);
    });

    test('evicts buffered requests whose locks were lost during an event-loop stall', async () => {
        vitest.useFakeTimers();

        const localStorage = new MemoryStorage({ persistStorage: false, writeMetadata: false });
        const queueInfo = await localStorage.requestQueues().getOrCreate('evict-lost-locks-on-stall');

        const consumer1 = new RequestQueueV2({ id: queueInfo.id, client: localStorage });
        const consumer2 = new RequestQueueV2({ id: queueInfo.id, client: localStorage });
        consumer1.requestLockSecs = 1;
        consumer2.requestLockSecs = 1;

        await consumer1.addRequests([
            { url: 'https://example.com/0', uniqueKey: '0' },
            { url: 'https://example.com/1', uniqueKey: '1' },
            { url: 'https://example.com/2', uniqueKey: '2' },
        ]);

        const req0 = await consumer1.fetchNextRequest();
        expect(req0?.url).toBe('https://example.com/0');
        await consumer1.markRequestHandled(req0!);

        // Simulate a 2.5s synchronous CPU event-loop stall on consumer1 (clock jumps without timers firing).
        vitest.setSystemTime(Date.now() + 2_500);

        // consumer2 legitimately acquires the expired remaining requests (1 and 2).
        const stolenByConsumer2 = await consumer2.fetchNextRequest();
        expect(stolenByConsumer2?.url).toBe('https://example.com/1');

        // When consumer1 unstalls, it must NOT return request 1 or 2 while consumer2 holds their locks.
        expect(await consumer1.fetchNextRequest()).toBeNull();

        await consumer2.drop();
    });

    test('caps MemoryStorage lock lease across many prolong cycles and handles stale markRequestHandled/reclaimRequest gracefully', async () => {
        vitest.useFakeTimers();

        const localStorage = new MemoryStorage({ persistStorage: false, writeMetadata: false });
        const queueInfo = await localStorage.requestQueues().getOrCreate('bounded-lease-and-stale-complete');

        const consumer1 = new RequestQueueV2({ id: queueInfo.id, client: localStorage });
        const consumer2 = new RequestQueueV2({ id: queueInfo.id, client: localStorage });
        consumer1.requestLockSecs = 60;
        consumer2.requestLockSecs = 60;

        await consumer1.addRequests(
            Array.from({ length: 10 }, (_, i) => ({ url: `https://example.com/${i}`, uniqueKey: `${i}` })),
        );

        // Process 6 requests taking 40s each (240s = 8 half-lock cycles) so buffered items undergo repeated prolongations
        for (let i = 0; i < 6; i++) {
            const req = await consumer1.fetchNextRequest();
            expect(req).not.toBeNull();
            await vitest.advanceTimersByTimeAsync(40_000);
            await consumer1.markRequestHandled(req!);
        }

        const inFlightStaleReq = await consumer1.fetchNextRequest();
        expect(inFlightStaleReq).not.toBeNull();

        // Simulate a 150s (2.5 * requestLockSecs) event-loop stall: leases must expire (not drift to 7+ minutes)
        vitest.setSystemTime(Date.now() + 150_000);

        const reclaimedByConsumer2 = await consumer2.fetchNextRequest();
        expect(reclaimedByConsumer2?.id).toBe(inFlightStaleReq!.id);

        // Stale consumer1 finishing late must return null cleanly without throwing or stripping consumer2's lock
        expect(await consumer1.reclaimRequest(inFlightStaleReq!)).toBeNull();
        expect(await consumer1.markRequestHandled(inFlightStaleReq!)).toBeNull();

        // consumer2 still owns the lock and can mark the request handled
        expect(await consumer2.markRequestHandled(reclaimedByConsumer2!)).not.toBeNull();

        // Even after consumer2 handled the request, stale consumer1 reclaimRequest must NOT resurrect it
        expect(await consumer1.reclaimRequest(inFlightStaleReq!)).toBeNull();
        expect(await consumer2.fetchNextRequest()).not.toMatchObject({ id: inFlightStaleReq!.id });

        // Non-lock 400 validation errors must still throw rather than being swallowed as lock loss
        const badReq = (await consumer2.fetchNextRequest())!;
        vitest
            .spyOn(consumer2.client, 'updateRequest')
            .mockRejectedValueOnce(
                Object.assign(new Error('Invalid payload'), { statusCode: 400, type: 'invalid-input' }),
            );
        await expect(consumer2.markRequestHandled(badReq)).rejects.toThrow('Invalid payload');

        await consumer2.drop();
    });

    test('does not drain or orphan-lock buffered requests when prolongRequestLock fails transiently during fetchNextRequest', async () => {
        vitest.useFakeTimers();

        const localStorage = new MemoryStorage({ persistStorage: false, writeMetadata: false });
        const queueInfo = await localStorage.requestQueues().getOrCreate('transient-dequeue-outage');

        const consumer = new RequestQueueV2({ id: queueInfo.id, client: localStorage });
        consumer.requestLockSecs = 60;

        await consumer.addRequests(
            Array.from({ length: 30 }, (_, i) => ({ url: `https://example.com/${i}`, uniqueKey: `${i}` })),
        );

        const first = await consumer.fetchNextRequest();
        expect(first?.url).toBe('https://example.com/0');

        await vitest.advanceTimersByTimeAsync(2_000);

        const rateLimitErr = Object.assign(new Error('Too Many Requests'), { statusCode: 429 });
        const prolongSpy = vitest.spyOn(consumer.client, 'prolongRequestLock').mockRejectedValue(rateLimitErr);
        const listAndLockSpy = vitest.spyOn(consumer.client, 'listAndLockHead');

        expect(await consumer.fetchNextRequest()).toBeNull();

        // Must stop on the first transient error without draining all 24 buffered items or locking the remaining 5
        expect(prolongSpy).toHaveBeenCalledTimes(1);
        expect(listAndLockSpy).not.toHaveBeenCalled();
        // eslint-disable-next-line dot-notation
        expect(consumer['queueHeadIds'].length()).toBe(24);

        prolongSpy.mockRestore();
        const recovered = await consumer.fetchNextRequest();
        expect(recovered?.url).toBe('https://example.com/1');

        await consumer.drop();
    });

    test('skips an individual lost head lock and returns the next valid buffered request without clock-skew loops', async () => {
        vitest.useFakeTimers();

        const localStorage = new MemoryStorage({ persistStorage: false, writeMetadata: false });
        const queueInfo = await localStorage.requestQueues().getOrCreate('skip-single-lost-lock');

        const consumer = new RequestQueueV2({ id: queueInfo.id, client: localStorage });
        consumer.requestLockSecs = 60;

        await consumer.addRequests([
            { url: 'https://example.com/0', uniqueKey: '0' },
            { url: 'https://example.com/1', uniqueKey: '1' },
            { url: 'https://example.com/2', uniqueKey: '2' },
        ]);

        const first = await consumer.fetchNextRequest();
        expect(first?.url).toBe('https://example.com/0');

        // Simulate request 1 losing its lock externally before halfLockMs while request 2 remains locked,
        // and simulate a skewed server clock in prolongRequestLock response.
        const originalProlong = consumer.client.prolongRequestLock.bind(consumer.client);
        let failedOnce = false;
        const prolongSpy = vitest.spyOn(consumer.client, 'prolongRequestLock').mockImplementation(async (id, opts) => {
            if (!failedOnce) {
                failedOnce = true;
                throw new Error(`Request with ID ${id} is locked by another client`);
            }
            await originalProlong(id, opts);
            // Return a server timestamp 45s behind client clock to ensure no 50ms prolong storm occurs
            return { lockExpiresAt: new Date(Date.now() - 45_000) };
        });

        const next = await consumer.fetchNextRequest();
        expect(next?.url).toBe('https://example.com/2');

        prolongSpy.mockClear();
        await vitest.advanceTimersByTimeAsync(1_000);
        expect(prolongSpy).not.toHaveBeenCalled();

        await consumer.drop();
    });

    test('releases newly acquired locks if migration occurs while listAndLockHead is in flight', async () => {
        const localStorage = new MemoryStorage({ persistStorage: false, writeMetadata: false });
        const queueInfo = await localStorage.requestQueues().getOrCreate('in-flight-migration');

        const consumer = new RequestQueueV2({ id: queueInfo.id, client: localStorage });
        await consumer.addRequests([
            { url: 'https://example.com/0', uniqueKey: '0' },
            { url: 'https://example.com/1', uniqueKey: '1' },
        ]);

        const originalListAndLock = consumer.client.listAndLockHead.bind(consumer.client);
        let releaseInFlight!: () => void;
        const inFlightGate = new Promise<void>((resolve) => {
            releaseInFlight = resolve;
        });
        let startedListAndLock!: () => void;
        const listAndLockStarted = new Promise<void>((resolve) => {
            startedListAndLock = resolve;
        });

        vitest.spyOn(consumer.client, 'listAndLockHead').mockImplementationOnce(async (opts) => {
            const locked = await originalListAndLock(opts);
            startedListAndLock();
            await inFlightGate;
            return locked;
        });

        const deleteLockSpy = vitest.spyOn(consumer.client, 'deleteRequestLock');

        const fetchPromise = consumer.fetchNextRequest();
        await listAndLockStarted;

        // Trigger migration cleanup while listAndLockHead is still in flight
        // eslint-disable-next-line dot-notation
        const clearPromise = consumer['_clearPossibleLocks']();
        releaseInFlight();

        await Promise.all([fetchPromise, clearPromise]);

        expect(deleteLockSpy).toHaveBeenCalledTimes(2);
        // eslint-disable-next-line dot-notation
        expect(consumer['queueHeadIds'].length()).toBe(0);
    });

    test('retains and retries unexpired buffered head locks on transient prolongRequestLock errors', async () => {
        vitest.useFakeTimers();

        const localStorage = new MemoryStorage({ persistStorage: false, writeMetadata: false });
        const queueInfo = await localStorage.requestQueues().getOrCreate('transient-prolong-error');

        const consumer = new RequestQueueV2({ id: queueInfo.id, client: localStorage });
        consumer.requestLockSecs = 60;

        await consumer.addRequests([
            { url: 'https://example.com/0', uniqueKey: '0' },
            { url: 'https://example.com/1', uniqueKey: '1' },
        ]);

        const first = await consumer.fetchNextRequest();
        expect(first?.url).toBe('https://example.com/0');

        // Inject a transient 503 error on the first background prolongation at t=30s
        const transientErr = Object.assign(new Error('Service Unavailable'), { statusCode: 503 });
        vitest.spyOn(consumer.client, 'prolongRequestLock').mockRejectedValueOnce(transientErr);

        await vitest.advanceTimersByTimeAsync(30_000);

        // Request 1 is still unexpired (30s left), so it must remain buffered and retry prolongation cleanly
        // eslint-disable-next-line dot-notation
        expect(consumer['queueHeadIds'].length()).toBe(1);

        await vitest.advanceTimersByTimeAsync(5_000);

        const second = await consumer.fetchNextRequest();
        expect(second?.url).toBe('https://example.com/1');

        await consumer.drop();
    });

    test('releases buffered lock after lease cap so another consumer can pick it up', async () => {
        vitest.useFakeTimers();

        try {
            const localStorage = new MemoryStorage({ persistStorage: false, writeMetadata: false });
            const queueInfo = await localStorage.requestQueues().getOrCreate('lease-cap-release-to-other-consumer');

            const consumer1 = new RequestQueueV2({ id: queueInfo.id, client: localStorage });
            const consumer2 = new RequestQueueV2({ id: queueInfo.id, client: localStorage });
            consumer1.requestLockSecs = 10;
            consumer2.requestLockSecs = 10;

            await consumer1.addRequests([
                { url: 'https://example.com/0', uniqueKey: '0' },
                { url: 'https://example.com/1', uniqueKey: '1' },
            ]);

            const first = await consumer1.fetchNextRequest();
            expect(first?.url).toBe('https://example.com/0');
            await consumer1.markRequestHandled(first!);

            // The second request remains buffered in consumer1's head. Advance past the lease cap
            // (2 * requestLockSecs = 20s) so consumer1 releases it instead of prolonging forever.
            await vitest.advanceTimersByTimeAsync(25_000);
            // eslint-disable-next-line dot-notation
            await (consumer1 as any).prolongHeadLocksPromise;

            // eslint-disable-next-line dot-notation
            expect(consumer1['queueHeadIds'].length()).toBe(0);

            const pickedByOther = await consumer2.fetchNextRequest();
            expect(pickedByOther?.url).toBe('https://example.com/1');

            await consumer1.drop();
            await consumer2.drop();
        } finally {
            vitest.useRealTimers();
        }
    });
});
