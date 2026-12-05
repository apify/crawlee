import { serviceLocator } from '@crawlee/core';
import { ImpitHttpClient } from '@crawlee/impit-client';
import type { CrawleeLogger, ISession } from '@crawlee/types';
import { Impit } from 'impit';

vi.mock('impit', () => ({
    Impit: vi.fn(
        class {
            fetch = vi.fn(async () => new Response('ok'));
        },
    ),
}));

describe('ImpitHttpClient', () => {
    beforeEach(() => {
        vi.mocked(Impit).mockClear();
    });

    test('reuses cached clients by default', async () => {
        const httpClient = new ImpitHttpClient();

        await httpClient.sendRequest(new Request('http://example.com'));
        await httpClient.sendRequest(new Request('http://example.com'));

        expect(Impit).toHaveBeenCalledTimes(1);
    });

    test('creates a new client for each request when cacheClients is false', async () => {
        const httpClient = new ImpitHttpClient({ cacheClients: false });

        await httpClient.sendRequest(new Request('http://example.com'));
        await httpClient.sendRequest(new Request('http://example.com'));

        expect(Impit).toHaveBeenCalledTimes(2);
    });

    test('forwards the per-request ignoreTlsErrors flag to the impit client', async () => {
        const httpClient = new ImpitHttpClient();

        await httpClient.sendRequest(new Request('http://example.com'), { ignoreTlsErrors: true });

        expect(Impit).toHaveBeenCalledWith(expect.objectContaining({ ignoreTlsErrors: true }));
    });

    test('keeps constructor-level ignoreTlsErrors when the per-request flag is absent', async () => {
        const httpClient = new ImpitHttpClient({ ignoreTlsErrors: true });

        await httpClient.sendRequest(new Request('http://example.com'));

        expect(Impit).toHaveBeenCalledWith(expect.objectContaining({ ignoreTlsErrors: true }));
    });

    test('lets the abort signal decide when a request times out, not the 30 s impit default', async () => {
        const httpClient = new ImpitHttpClient();
        const { signal } = new AbortController();

        await httpClient.sendRequest(new Request('http://example.com'), { signal });

        const { fetch } = vi.mocked(Impit).mock.instances[0];
        const [, init] = vi.mocked(fetch).mock.calls[0];
        expect(init).toMatchObject({ signal });
        expect(init?.timeout).toBeNull();
    });

    test('cancels the download when the abort signal fires after the response headers', async () => {
        const cancel = vi.fn();
        const body = new ReadableStream({ pull: async () => new Promise(() => {}), cancel });
        vi.mocked(Impit).mockImplementationOnce(
            class {
                fetch = vi.fn(async () => new Response(body));
            } as any,
        );
        const httpClient = new ImpitHttpClient();
        const controller = new AbortController();

        const response = await httpClient.sendRequest(new Request('http://example.com'), {
            signal: controller.signal,
        });
        const reading = response.text();
        controller.abort();

        await expect(reading).rejects.toThrow();
        await vi.waitFor(() => expect(cancel).toHaveBeenCalled());
    });

    test('keeps the impit default timeout when there is no abort signal', async () => {
        const httpClient = new ImpitHttpClient();

        await httpClient.sendRequest(new Request('http://example.com'));

        const { fetch } = vi.mocked(Impit).mock.instances[0];
        const [, init] = vi.mocked(fetch).mock.calls[0];
        expect(init?.timeout).toBeUndefined();
    });

    test('constructor-level browser takes precedence over the session fingerprint', async () => {
        const httpClient = new ImpitHttpClient({ browser: 'firefox144' });
        const session = { fingerprint: { browser: 'chrome' } } as ISession;

        await httpClient.sendRequest(new Request('http://example.com'), { session });

        expect(Impit).toHaveBeenCalledTimes(1);
        expect(Impit).toHaveBeenCalledWith(expect.objectContaining({ browser: 'firefox144' }));
    });

    test('warns on the passed logger only when the browser option is set', () => {
        const logger = { warningOnce: vi.fn() } as unknown as CrawleeLogger;

        void new ImpitHttpClient({ logger });
        expect(logger.warningOnce).not.toHaveBeenCalled();

        void new ImpitHttpClient({ browser: 'firefox144', logger });
        expect(logger.warningOnce).toHaveBeenCalledWith(expect.stringContaining('incompatible Session setups'));
    });

    test('warns on the service locator logger when no logger is passed', () => {
        const warningOnce = vi.spyOn(serviceLocator.getLogger(), 'warningOnce').mockImplementation(() => {});

        void new ImpitHttpClient({ browser: 'firefox144' });
        expect(warningOnce).toHaveBeenCalledWith(expect.stringContaining('incompatible Session setups'));
    });

    test('uses the session fingerprint when no browser is set on the client', async () => {
        const httpClient = new ImpitHttpClient();
        const session = { fingerprint: { browser: 'firefox' } } as ISession;

        await httpClient.sendRequest(new Request('http://example.com'), { session });

        expect(Impit).toHaveBeenCalledWith(expect.objectContaining({ browser: expect.stringMatching(/^firefox/) }));
    });

    test('caches all 15 default browser profiles without eviction when no proxies are configured', async () => {
        const httpClient = new ImpitHttpClient();
        const randomSpy = vi.spyOn(Math, 'random');

        // Deterministically hit all 11 Chrome profiles and all 4 Firefox profiles.
        const sessions: ISession[] = [
            ...Array.from({ length: 11 }, (_, i) => {
                randomSpy.mockReturnValueOnce(i / 11);
                return { fingerprint: { browser: 'chrome' } } as ISession;
            }),
            ...Array.from({ length: 4 }, (_, i) => {
                randomSpy.mockReturnValueOnce(i / 4);
                return { fingerprint: { browser: 'firefox' } } as ISession;
            }),
        ];

        for (const session of sessions) {
            await httpClient.sendRequest(new Request('http://example.com'), { session });
        }

        const constructedBrowsers = vi.mocked(Impit).mock.calls.map(([opts]) => opts?.browser);
        expect(constructedBrowsers).toHaveLength(15);
        expect(new Set(constructedBrowsers).size).toBe(15);

        // Replaying every session must hit the cache with zero new Impit constructions.
        for (const session of sessions) {
            await httpClient.sendRequest(new Request('http://example.com'), { session });
        }

        expect(Impit).toHaveBeenCalledTimes(15);
        randomSpy.mockRestore();
    });

    test('caches all 150 proxy and browser profile combinations under the default limit', async () => {
        const httpClient = new ImpitHttpClient();
        const randomSpy = vi.spyOn(Math, 'random');

        const pairs: { session: ISession; proxyUrl: string }[] = [];
        for (let p = 0; p < 10; p++) {
            const proxyUrl = `http://proxy-${p}.example.com:8000`;
            for (let i = 0; i < 11; i++) {
                randomSpy.mockReturnValueOnce(i / 11);
                pairs.push({ session: { fingerprint: { browser: 'chrome' } } as ISession, proxyUrl });
            }
            for (let i = 0; i < 4; i++) {
                randomSpy.mockReturnValueOnce(i / 4);
                pairs.push({ session: { fingerprint: { browser: 'firefox' } } as ISession, proxyUrl });
            }
        }

        for (const { session, proxyUrl } of pairs) {
            await httpClient.sendRequest(new Request('http://example.com'), { session, proxyUrl });
        }

        const constructedTuples = vi.mocked(Impit).mock.calls.map(([opts]) => `${opts?.proxyUrl}|${opts?.browser}`);
        expect(constructedTuples).toHaveLength(150);
        expect(new Set(constructedTuples).size).toBe(150);

        for (const { session, proxyUrl } of pairs) {
            await httpClient.sendRequest(new Request('http://example.com'), { session, proxyUrl });
        }

        expect(Impit).toHaveBeenCalledTimes(150);
        randomSpy.mockRestore();
    });

    test('evicts the least recently used client when maxClientCacheSize is exceeded', async () => {
        const httpClient = new ImpitHttpClient({ browser: 'chrome142', maxClientCacheSize: 2 });
        const proxyA = 'http://proxy-a.example.com:8000';
        const proxyB = 'http://proxy-b.example.com:8000';
        const proxyC = 'http://proxy-c.example.com:8000';

        // Access A, B, A (promotes A), C (evicts B), A (hits), B (misses & evicts C)
        for (const proxyUrl of [proxyA, proxyB, proxyA, proxyC, proxyA, proxyB]) {
            await httpClient.sendRequest(new Request('http://example.com'), { proxyUrl });
        }

        const constructedProxies = vi.mocked(Impit).mock.calls.map(([opts]) => opts?.proxyUrl);
        expect(constructedProxies).toEqual([proxyA, proxyB, proxyC, proxyB]);
        // maxClientCacheSize must not be forwarded to the underlying Impit constructor.
        for (const [opts] of vi.mocked(Impit).mock.calls) {
            expect(opts).not.toHaveProperty('maxClientCacheSize');
        }
    });

    test('retains 256 cached clients by default and evicts the oldest on the 257th', async () => {
        const httpClient = new ImpitHttpClient({ browser: 'chrome142' });
        const proxies = Array.from({ length: 257 }, (_, i) => `http://proxy-${i}.example.com:8000`);

        for (let i = 0; i < 256; i++) {
            await httpClient.sendRequest(new Request('http://example.com'), { proxyUrl: proxies[i] });
        }
        expect(Impit).toHaveBeenCalledTimes(256);

        // Replaying the 256th entry and the 2nd entry must hit without evicting; inserting the 257th evicts proxy-0.
        await httpClient.sendRequest(new Request('http://example.com'), { proxyUrl: proxies[255] });
        await httpClient.sendRequest(new Request('http://example.com'), { proxyUrl: proxies[1] });
        expect(Impit).toHaveBeenCalledTimes(256);

        await httpClient.sendRequest(new Request('http://example.com'), { proxyUrl: proxies[256] });
        expect(Impit).toHaveBeenCalledTimes(257);

        // proxy-1 is still cached; proxy-0 was evicted as LRU and must construct a new client.
        await httpClient.sendRequest(new Request('http://example.com'), { proxyUrl: proxies[1] });
        expect(Impit).toHaveBeenCalledTimes(257);

        await httpClient.sendRequest(new Request('http://example.com'), { proxyUrl: proxies[0] });
        expect(Impit).toHaveBeenCalledTimes(258);
    });

    test.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
        'rejects invalid maxClientCacheSize (%s)',
        (invalidSize) => {
            expect(() => new ImpitHttpClient({ maxClientCacheSize: invalidSize })).toThrow(RangeError);
        },
    );
});
