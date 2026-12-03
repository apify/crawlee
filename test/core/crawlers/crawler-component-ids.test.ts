import type * as Basic from '@crawlee/basic';

// Fresh modules reset the per-process id counters, so the crawler index and the standalone component ids all start at `0`.
async function importFresh(): Promise<typeof Basic> {
    vitest.resetModules();
    const basic = await import('@crawlee/basic');
    basic.serviceLocator.setStorageBackend(new basic.MemoryStorageBackend());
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

describe('useState() of crawlers without an id', () => {
    test('warns only once a second crawler uses it', async () => {
        const { BasicCrawler, serviceLocator } = await importFresh();
        const loggerSpy = vitest.spyOn(serviceLocator.getLogger(), 'warningOnce');
        const [first, second] = [
            new BasicCrawler({ requestHandler: async () => {} }),
            new BasicCrawler({ requestHandler: async () => {} }),
        ];

        await first.useState();
        await first.useState();
        expect(loggerSpy).not.toBeCalled();

        await second.useState();
        expect(loggerSpy).toBeCalledWith(expect.stringContaining('Multiple crawler instances are calling useState()'));
    });
});
