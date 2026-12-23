import type * as Basic from '@crawlee/basic';

// Fresh modules reset the per-process id counters, so the crawler index and the standalone component ids all start at `0`.
// Passing the previous module's backend keeps its storages, which makes the fresh import a restart.
async function importFresh(storageBackend?: Basic.StorageBackend): Promise<typeof Basic> {
    vitest.resetModules();
    const basic = await import('@crawlee/basic');
    basic.serviceLocator.setStorageBackend(storageBackend ?? new basic.MemoryStorageBackend());
    return basic;
}

describe('explicit crawler IDs', () => {
    test('rejects a duplicate ID and accepts a distinct one', async () => {
        const { BasicCrawler } = await importFresh();

        new BasicCrawler({ id: 'listing' });

        expect(() => new BasicCrawler({ id: 'listing' })).toThrow('Crawler ID "listing" is already in use');
        expect(() => new BasicCrawler({ id: 'detail' })).not.toThrow();
    });

    test('allows retrying an ID after construction fails', async () => {
        const { BasicCrawler, RequestQueue } = await importFresh();
        const queue = await RequestQueue.open();

        expect(() => new BasicCrawler({ id: 'listing', requestQueue: queue, requestManager: queue })).toThrow(
            'The `requestManager` option cannot be used in conjunction',
        );
        expect(() => new BasicCrawler({ id: 'listing' })).not.toThrow();
    });

    test('keeps an ID taken after a run and frees it once the crawler is destroyed', async () => {
        const { BasicCrawler } = await importFresh();

        const crawler = new BasicCrawler({ id: 'listing', requestHandler: async () => {} });
        await crawler.run([]);

        expect(() => new BasicCrawler({ id: 'listing' })).toThrow('Crawler ID "listing" is already in use');

        await crawler.destroy();

        expect(() => new BasicCrawler({ id: 'listing' })).not.toThrow();
    });

    test('a repeated destroy() does not free the ID of a newer crawler', async () => {
        const { BasicCrawler } = await importFresh();

        const first = new BasicCrawler({ id: 'listing' });
        await first.destroy();
        new BasicCrawler({ id: 'listing' });
        await first.destroy();

        expect(() => new BasicCrawler({ id: 'listing' })).toThrow('Crawler ID "listing" is already in use');
    });

    test('rejects an ID generated for a crawler without one', async () => {
        const { BasicCrawler } = await importFresh();

        new BasicCrawler();

        expect(() => new BasicCrawler({ id: '0' })).toThrow(
            'Crawler ID "0" is already in use by a crawler created without an `id`',
        );
    });

    test('does not generate an ID that is already in use', async () => {
        const { BasicCrawler, EventType, serviceLocator } = await importFresh();
        const listener = vitest.fn();
        serviceLocator.getEventManager().on(EventType.STATUS_MESSAGE, listener);

        new BasicCrawler({ id: '1' });
        new BasicCrawler().setStatusMessage('hello');

        expect(listener).toBeCalledWith(expect.objectContaining({ crawlerId: '2' }));
    });
});

describe('components built by a crawler without an id', () => {
    test('do not share per-domain queues with a standalone ThrottlingRequestManager', async () => {
        const { BasicCrawler, RequestQueue, ThrottlingRequestManager } = await importFresh();
        const userManager = new ThrottlingRequestManager({
            inner: await RequestQueue.open({ alias: 'user-inner' }),
            domains: ['example.com'],
        });
        const crawler = new BasicCrawler({ sameDomainDelaySecs: 1, requestHandler: async () => {} });

        await crawler.addRequests(['https://example.com/belongs-to-the-crawler']);

        expect(await userManager.getPendingCount()).toBe(0);
    });

    test('do not share the persisted state of a standalone SessionPool', async () => {
        const { BasicCrawler, KeyValueStore, SessionPool } = await importFresh();
        const userPool = new SessionPool({ maxPoolSize: 1 });
        const userSession = await userPool.getSession();
        const crawler = new BasicCrawler({ requestHandler: async () => {} });
        await crawler.run(['https://example.com']);

        await userPool.persistState();
        await (crawler.sessionPool as Basic.SessionPool).persistState();

        const store = await KeyValueStore.open();
        const record = await store.getValue<{ sessions: { id: string }[] }>(
            `CRAWLEE_SESSION_POOL_STATE_${userPool.id}`,
        );
        expect(record!.sessions.map((s) => s.id)).toEqual([userSession!.id]);
    });

    test('do not share the persistence key of a standalone Statistics', async () => {
        const { BasicCrawler, Statistics } = await importFresh();
        const userStatistics = new Statistics();
        const crawler = new BasicCrawler({ requestHandler: async () => {} });

        expect((crawler.statistics as Basic.Statistics).id).not.toBe(userStatistics.id);
    });
});

describe('the request queue of a crawler created in a different order after a restart', () => {
    const requestHandler = async () => {};

    test('is the one the crawler with the same id had', async () => {
        const before = await importFresh();
        new before.BasicCrawler({ id: 'first', requestHandler });
        await new before.BasicCrawler({ id: 'second', requestHandler }).addRequests(['https://example.com/second']);

        const after = await importFresh(before.serviceLocator.getStorageBackend());
        const second = new after.BasicCrawler({ id: 'second', requestHandler });

        expect(await (await second.getRequestManager()).getPendingCount()).toBe(1);
    });

    test('is not the default queue of a crawler with another id', async () => {
        const before = await importFresh();
        await new before.BasicCrawler({ id: 'first', requestHandler }).addRequests(['https://example.com/first']);

        const after = await importFresh(before.serviceLocator.getStorageBackend());
        const second = new after.BasicCrawler({ id: 'second', requestHandler });

        expect(await (await second.getRequestManager()).getPendingCount()).toBe(0);
    });

    test('is refused without an id when it belonged to a crawler with other routes', async () => {
        const before = await importFresh();
        const listing = new before.BasicCrawler();
        listing.router.addHandler('LIST', requestHandler);
        await listing.addRequests(['https://example.com/list']);

        const after = await importFresh(before.serviceLocator.getStorageBackend());
        const detail = new after.BasicCrawler();
        detail.router.addHandler('DETAIL', requestHandler);

        await expect(detail.getRequestManager()).rejects.toThrow(/belongs to the request queue of BasicCrawler/);
    });
});

describe('what a crawler persists without an id, after a restart that creates things in a different order', () => {
    const requestHandler = async () => {};

    test('refuses the useState() state of another crawler', async () => {
        const before = await importFresh();
        const listing = new before.BasicCrawler();
        listing.router.addHandler('LIST', requestHandler);
        await listing.useState();

        const after = await importFresh(before.serviceLocator.getStorageBackend());
        const detail = new after.BasicCrawler();
        detail.router.addHandler('DETAIL', requestHandler);

        await expect(detail.useState()).rejects.toThrow(/belongs to the useState\(\) state of BasicCrawler/);
    });

    test('only warns when an identical crawler may claim it after the restart', async () => {
        const before = await importFresh();
        const first = new before.BasicCrawler({ requestHandler });
        new before.BasicCrawler({ requestHandler });
        await first.useState();

        const after = await importFresh(before.serviceLocator.getStorageBackend());
        const loggerSpy = vitest.spyOn(after.serviceLocator.getLogger(), 'warningOnce');
        const [first2, second] = [
            new after.BasicCrawler({ requestHandler }),
            new after.BasicCrawler({ requestHandler }),
        ];

        await expect(second.useState()).resolves.toEqual({});
        await expect(first2.useState()).resolves.toEqual({});
        expect(loggerSpy).toHaveBeenCalledWith(expect.stringContaining('cannot tell them apart'));
    });

    test('refuses a new useState() state to a crawler whose own one moved with no identical crawler around', async () => {
        const before = await importFresh();
        new before.BasicCrawler({ requestHandler });
        await new before.BasicCrawler({ requestHandler }).useState();

        const after = await importFresh(before.serviceLocator.getStorageBackend());
        const only = new after.BasicCrawler({ requestHandler });

        await expect(only.useState()).rejects.toThrow(
            /would use a new 'CRAWLEE_STATE_0' instead of its own 'CRAWLEE_STATE_1'/,
        );
    });

    test('is refused to a standalone Statistics that takes its number', async () => {
        const before = await importFresh();
        const statistics = new before.BasicCrawler({ requestHandler }).statistics as Basic.Statistics;
        await statistics.startCapturing();
        statistics.state.requestsFailed = 42;
        await statistics.stopCapturing();

        const after = await importFresh(before.serviceLocator.getStorageBackend());
        const standalone = new after.Statistics();

        await expect(standalone.startCapturing()).rejects.toThrow(/belongs to the Statistics of BasicCrawler/);

        // The teardown a failed crawler startup runs must not write over the other owner's record.
        await standalone.stopCapturing();
        const store = await after.KeyValueStore.open();
        expect(await store.getValue('CRAWLEE_CRAWLER_STATISTICS_0')).toMatchObject({ requestsFailed: 42 });
    });

    test('reopens the default statistics of an AdaptivePlaywrightCrawler with an id', async () => {
        const importAdaptive = async (storageBackend: Basic.StorageBackend) => {
            const { AdaptivePlaywrightCrawler, serviceLocator } = await import('@crawlee/playwright');
            serviceLocator.setStorageBackend(storageBackend);
            return AdaptivePlaywrightCrawler;
        };

        const before = await importFresh();
        const BeforeCrawler = await importAdaptive(before.serviceLocator.getStorageBackend());
        for (const [id, requestsFailed] of [
            ['a', 11],
            ['b', 22],
        ] as const) {
            const statistics = new BeforeCrawler({ id, requestHandler }).statistics as unknown as Basic.Statistics;
            await statistics.startCapturing();
            statistics.state.requestsFailed = requestsFailed;
            await statistics.stopCapturing();
        }

        const after = await importFresh(before.serviceLocator.getStorageBackend());
        const AfterCrawler = await importAdaptive(after.serviceLocator.getStorageBackend());
        const statistics = new AfterCrawler({ id: 'b', requestHandler }).statistics as unknown as Basic.Statistics;
        await statistics.startCapturing();

        expect(statistics.state.requestsFailed).toBe(22);
    });

    test('is refused to a standalone ThrottlingRequestManager that takes its per-domain queues', async () => {
        const before = await importFresh();
        await new before.BasicCrawler({ sameDomainDelaySecs: 1, requestHandler }).addRequests(['https://example.com']);

        const after = await importFresh(before.serviceLocator.getStorageBackend());
        const standalone = new after.ThrottlingRequestManager({
            inner: await after.RequestQueue.open({ alias: 'user-inner' }),
            domains: ['example.com'],
        });

        await expect(standalone.addRequest({ url: 'https://example.com/standalone' })).rejects.toThrow(
            /belongs to the ThrottlingRequestManager of BasicCrawler/,
        );
    });
});
