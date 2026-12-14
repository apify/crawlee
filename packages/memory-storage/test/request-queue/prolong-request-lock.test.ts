import { rm } from 'node:fs/promises';
import { resolve } from 'node:path';

import { MemoryStorage } from '@crawlee/memory-storage';

describe('RequestQueue lock ownership and expiry', () => {
    const tmpLocation = resolve(__dirname, './tmp/prolong-request-lock');

    afterEach(async () => {
        vitest.useRealTimers();
        await rm(tmpLocation, { force: true, recursive: true });
    });

    test('rejects prolonging an unlocked or expired request lock', async () => {
        vitest.useFakeTimers();

        const storage = new MemoryStorage({ persistStorage: false });
        const { id } = await storage.requestQueues().getOrCreate('expired-lock');
        const client = storage.requestQueue(id, { clientKey: 'client-1' });

        const { requestId } = await client.addRequest({ url: 'https://example.com/1', uniqueKey: '1' });

        // Never locked yet -> cannot prolong
        await expect(client.prolongRequestLock(requestId, { lockSecs: 10 })).rejects.toThrow('is not locked');

        await client.listAndLockHead({ limit: 1, lockSecs: 10 });
        vitest.advanceTimersByTime(10_001);

        // Lock expired -> cannot prolong
        await expect(client.prolongRequestLock(requestId, { lockSecs: 10 })).rejects.toThrow('is not locked');
    });

    test('prevents another clientKey from prolonging or deleting an active lock (in-memory and across fs workers)', async () => {
        const worker1Storage = new MemoryStorage({
            localDataDirectory: tmpLocation,
            persistStorage: true,
            writeMetadata: true,
        });
        const { id } = await worker1Storage.requestQueues().getOrCreate('multi-worker-locks');
        const worker1Queue = worker1Storage.requestQueue(id, { clientKey: 'worker-1' });

        const { requestId } = await worker1Queue.addRequest({ url: 'https://example.com/1', uniqueKey: '1' });
        await worker1Storage.teardown();

        // Worker 2 opens the same on-disk queue in a separate MemoryStorage instance (as in worker_threads)
        const worker2Storage = new MemoryStorage({
            localDataDirectory: tmpLocation,
            persistStorage: true,
            writeMetadata: true,
        });
        const { id: worker2QueueId } = await worker2Storage.requestQueues().getOrCreate('multi-worker-locks');
        expect(worker2QueueId).toBe(id);
        const worker2Queue = worker2Storage.requestQueue(worker2QueueId, { clientKey: 'worker-2' });

        // Worker 1 locks the request first (caches locked state in worker1Storage)
        const firstLock = await worker1Queue.listAndLockHead({ limit: 1, lockSecs: 5 });
        expect(firstLock.items).toHaveLength(1);

        // Worker 2 cannot prolong or delete Worker 1's active lock
        await expect(worker2Queue.prolongRequestLock(requestId, { lockSecs: 10 })).rejects.toThrow(
            'locked by another client',
        );
        await expect(worker2Queue.deleteRequestLock(requestId)).rejects.toThrow('locked by another client');

        // Release and re-lock for 1s so we can deterministically test cross-worker expiry without CI jitter
        await worker1Queue.deleteRequestLock(requestId);
        await worker1Queue.listAndLockHead({ limit: 1, lockSecs: 1 });

        // Wait for Worker 1's 1s lock to expire on disk, then Worker 2 acquires it
        await new Promise((r) => setTimeout(r, 1_100));
        const secondLock = await worker2Queue.listAndLockHead({ limit: 1, lockSecs: 30 });
        expect(secondLock.items).toHaveLength(1);

        // Worker 1 (even with stale in-memory cache!) must NOT be able to prolong or delete Worker 2's active lock
        await expect(worker1Queue.prolongRequestLock(requestId, { lockSecs: 30 })).rejects.toThrow(
            'locked by another client',
        );
        await expect(worker1Queue.deleteRequestLock(requestId)).rejects.toThrow('locked by another client');

        await Promise.all([worker1Storage.teardown(), worker2Storage.teardown()]);
    });

    test('prevents stale clientKey updateRequest from stripping another client lock and shares forefront across clients', async () => {
        vitest.useFakeTimers();

        const storage = new MemoryStorage({ persistStorage: false });
        const { id } = await storage.requestQueues().getOrCreate('multi-client-update-and-forefront');
        const client1 = storage.requestQueue(id, { clientKey: 'client-1' });
        const client2 = storage.requestQueue(id, { clientKey: 'client-2' });

        const req1 = await client1.addRequest({ url: 'https://example.com/1', uniqueKey: '1' });
        await client1.addRequest({ url: 'https://example.com/2', uniqueKey: '2' });

        // Client 1 locks req1 for 1s, then stalls past expiry
        await client1.listAndLockHead({ limit: 1, lockSecs: 1 });
        vitest.advanceTimersByTime(1_500);

        // Client 2 legitimately acquires req1 for 30s
        const lockedByClient2 = await client2.listAndLockHead({ limit: 1, lockSecs: 30 });
        expect(lockedByClient2.items[0].id).toBe(req1.requestId);

        // Stale Client 1 attempting updateRequest (reclaimRequest / markRequestHandled) must fail, keeping Client 2's lock intact
        await expect(
            client1.updateRequest({
                id: req1.requestId,
                url: 'https://example.com/1',
                uniqueKey: '1',
                retryCount: 1,
            }),
        ).rejects.toThrow('locked by another client');

        await expect(
            client1.updateRequest({
                id: req1.requestId,
                url: 'https://example.com/1',
                uniqueKey: '1',
                handledAt: new Date().toISOString(),
            }),
        ).rejects.toThrow('locked by another client');

        // Forefront request added by Client 1 must be prioritized when Client 2 calls listAndLockHead
        const urgent = await client1.addRequest(
            { url: 'https://example.com/urgent', uniqueKey: 'urgent' },
            { forefront: true },
        );
        const nextForClient2 = await client2.listAndLockHead({ limit: 1, lockSecs: 30 });
        expect(nextForClient2.items[0].id).toBe(urgent.requestId);
    });

    test('handles ENOENT gracefully if an on-disk request file disappears after cache sweep', async () => {
        const storage = new MemoryStorage({
            localDataDirectory: tmpLocation,
            persistStorage: true,
            writeMetadata: false,
        });
        const { id } = await storage.requestQueues().getOrCreate('missing-file-resilience');
        const client = storage.requestQueue(id, { clientKey: 'client-1' });
        const canonicalQueue = storage.requestQueuesHandled.find((q) => q.id === id)!;

        const req1 = await client.addRequest({ url: 'https://example.com/1', uniqueKey: '1' }, { forefront: true });
        const req2 = await client.addRequest({ url: 'https://example.com/2', uniqueKey: '2' });

        const dropFromDisk = async (requestId: string) => {
            const entry = (canonicalQueue as any).requests.get(requestId);
            entry.data = undefined;
            entry.orderNo = undefined;
            await rm(resolve(canonicalQueue.requestQueueDirectory, `${requestId}.json`), { force: true });
        };

        // 1. listHead evicts ENOENT without throwing
        await dropFromDisk(req1.requestId);
        const head = await client.listHead();
        expect(head.items.map((item) => item.id)).toEqual([req2.requestId]);

        // 2. addRequest re-inserts cleanly after ENOENT on an un-evicted entry
        await client.addRequest({ url: 'https://example.com/1', uniqueKey: '1' });
        await dropFromDisk(req1.requestId);
        const reAdded = await client.addRequest({ url: 'https://example.com/1', uniqueKey: '1' });
        expect(reAdded.wasAlreadyPresent).toBe(false);

        // 3. getRequest returns undefined on ENOENT
        await dropFromDisk(req1.requestId);
        await expect(client.getRequest(req1.requestId)).resolves.toBeUndefined();

        // 4. deleteRequest handles ENOENT on an un-evicted entry
        await client.addRequest({ url: 'https://example.com/1', uniqueKey: '1' });
        await dropFromDisk(req1.requestId);
        await expect(client.deleteRequest(req1.requestId)).resolves.toBeUndefined();

        // 5. listAndLockHead evicts ENOENT cleanly and keeps pendingRequestCount accurate
        await client.addRequest({ url: 'https://example.com/1', uniqueKey: '1' }, { forefront: true });
        await dropFromDisk(req1.requestId);

        const locked = await client.listAndLockHead({ limit: 10, lockSecs: 30 });
        expect(locked.items.map((item) => item.id)).toEqual([req2.requestId]);

        const info = await client.get();
        expect(info?.pendingRequestCount).toBe(1);

        await storage.teardown();
    });
});
