import { getEventListeners } from 'node:events';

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

        const response = await httpClient.sendRequest(new Request('http://example.com'), { signal });

        const { fetch } = vi.mocked(Impit).mock.instances[0];
        const [, init] = vi.mocked(fetch).mock.calls[0];
        expect(init?.signal).toBeInstanceOf(AbortSignal);
        expect(init?.timeout).toBeNull();
        await expect(response.text()).resolves.toBe('ok');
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
        const reason = new Error('aborted');
        controller.abort(reason);

        const { fetch } = vi.mocked(Impit).mock.instances[0];
        const [, init] = vi.mocked(fetch).mock.calls[0];
        expect(init?.signal?.reason).toBe(reason);
        await expect(reading).rejects.toBe(reason);
        await vi.waitFor(() => {
            expect(cancel).toHaveBeenCalled();
            expect(getEventListeners(controller.signal, 'abort')).toHaveLength(0);
        });
    });

    test('releases the abort listener when fetching the headers fails', async () => {
        const error = new Error('network error');
        vi.mocked(Impit).mockImplementationOnce(
            class {
                fetch = vi.fn(async () => {
                    throw error;
                });
            } as any,
        );
        const httpClient = new ImpitHttpClient();
        const { signal } = new AbortController();

        await expect(httpClient.sendRequest(new Request('http://example.com'), { signal })).rejects.toBe(error);
        expect(getEventListeners(signal, 'abort')).toHaveLength(0);
    });

    test('releases the abort listener when the body stream errors', async () => {
        const error = new Error('stream error');
        const body = new ReadableStream({
            pull: () => {
                throw error;
            },
        });
        vi.mocked(Impit).mockImplementationOnce(
            class {
                fetch = vi.fn(async () => new Response(body));
            } as any,
        );
        const httpClient = new ImpitHttpClient();
        const { signal } = new AbortController();

        const response = await httpClient.sendRequest(new Request('http://example.com'), { signal });

        await expect(response.text()).rejects.toBe(error);
        await vi.waitFor(() => expect(getEventListeners(signal, 'abort')).toHaveLength(0));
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
});
