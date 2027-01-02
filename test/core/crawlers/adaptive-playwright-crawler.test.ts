import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import type { Server } from 'node:http';
import { createServer as createHttpsServer } from 'node:https';
import type { AddressInfo } from 'node:net';

import { Statistics, ThrottlingRequestManager } from '@crawlee/basic';
import {
    BaseCrawleeLogger,
    Configuration,
    type CrawleeLogger,
    type CrawleeLoggerOptions,
    Dataset,
    EventType,
    KeyValueStore,
    MemoryStorageBackend,
    serviceLocator,
} from '@crawlee/core';
import { BaseHttpClient, FetchHttpClient, ResponseWithUrl } from '@crawlee/http-client';
import type {
    AdaptivePlaywrightCrawlerContext,
    AdaptivePlaywrightCrawlerOptions,
    LoadedContext,
    PlaywrightCrawlingContext,
    Request,
} from '@crawlee/playwright';
import {
    AdaptivePlaywrightCrawler,
    adaptivePlaywrightCrawlerStatisticState,
    createAdaptivePlaywrightRouter,
    fullResultComparator,
    playwrightBrowserPool,
    RenderingTypePredictor,
    RequestList,
    RequestQueue,
    RequestValidationError,
} from '@crawlee/playwright';
import type { Dictionary } from '@crawlee/types';
import { sleep } from 'crawlee';
import express from 'express';
import playwright from 'playwright';
import { generate } from 'selfsigned';
import { z } from 'zod';

import { startExpressAppPromise } from '../../shared/_helper.js';

// A minimal logger that records every message into a shared array. Child loggers share the same
// array, so messages emitted by the crawler's prefixed child logger are captured as well.
class RecordingLogger extends BaseCrawleeLogger {
    readonly #messages: string[];

    constructor(messages: string[]) {
        super();
        this.#messages = messages;
    }

    logWithLevel(_level: number, message: string): void {
        this.#messages.push(message);
    }

    protected createChild(_options: Partial<CrawleeLoggerOptions>): CrawleeLogger {
        return new RecordingLogger(this.#messages);
    }
}

describe('AdaptivePlaywrightCrawler', () => {
    // Set up an express server that will serve test pages
    const HOSTNAME = '127.0.0.1';
    let port: number;
    let server: Server;
    let lastDynamicRequestUserAgent: string | undefined;

    beforeAll(async () => {
        const app = express();
        server = await startExpressAppPromise(app, 0);
        port = (server.address() as AddressInfo).port;

        app.get('/static', (_req, res) => {
            res.status(200);
            res.send(`
                <html>
                    <head>
                        <title>Example Domain</title>
                    </head>
                    <body>
                        <h1>Heading</h1>
                        <a href="/static?q=1">Link 1</a>
                        <a href="/static?q=2">Link 2</a>
                        <a href="/static?q=3">Link 3</a>
                        <a href="/static?q=4">Link 4</a>
                        <a href="/static?q=5">Link 5</a>
                    </body>
                </html>
             `);
        });

        app.get('/slow', (_req, res) => {
            setTimeout(() => res.status(200).send('<html><body><h1>Heading</h1></body></html>'), 2000);
        });

        app.get('/dynamic', (req, res) => {
            lastDynamicRequestUserAgent = req.headers['user-agent'];
            res.status(200);
            res.send(`
                <html>
                    <head>
                        <title>Example Domain</title>
                        <script type="text/javascript">
                            setTimeout(() => {
                                document.body.innerHTML = [
                                    '<h1>Heading</h1>',
                                    '<a href="/static?q=1">Link 1</a>',
                                    '<a href="/static?q=2">Link 2</a>',
                                    '<a href="/static?q=3">Link 3</a>',
                                    '<a href="/static?q=4">Link 4</a>',
                                    '<a href="/static?q=5">Link 5</a>',
                                ].join(" ")
                            }, 500)
                        </script>
                    </head>
                    <body>
                    </body>
                </html>
             `);
        });

        app.get('/external-links', (_req, res) => {
            res.status(200);
            res.send(`
                <html>
                    <head>
                        <title>Example Domain</title>
                    </head>
                    <body>
                        <h1>Heading</h1>
                        <a href="/external-redirect">External redirect</a>
                        <a href="https://google.com/">Outbound link</a>
                    </body>
                </html>
             `);
        });

        app.get('/external-redirect', (_req, res) => {
            res.status(302);
            res.setHeader('Location', 'https://google.com');
            res.send('Redirecting...');
        });

        app.get('/plain', (_req, res) => {
            res.status(200).type('text/plain').send('hello');
        });

        app.get('/iframe', (_req, res) => {
            res.status(200).send(`<html><body><iframe srcdoc="<p id='inner'>inside</p>"></iframe></body></html>`);
        });

        app.get('/repeated-headers', (_req, res) => {
            res.cookie('a', '1');
            res.cookie('b', '2');
            res.append('X-Repeated', ['first', 'second']);
            res.status(200).send('<html><body><h1>Heading</h1></body></html>');
        });

        app.get('/download', (_req, res) => {
            res.attachment('file.pdf').send('%PDF-1.4');
        });

        app.get('/multiple-choices', (_req, res) => {
            res.status(300).send('<html><body><h1>Heading</h1></body></html>');
        });
    });
    afterAll(async () => {
        server.close();
    });

    beforeEach(async () => {
        // The global test setup (`test/vitest.setup.ts`) already calls `serviceLocator.reset()` before
        // each test, which clears the storage-instance cache; here we just install a fresh in-memory
        // storage backend for this suite.
        serviceLocator.setStorageBackend(new MemoryStorageBackend());
        lastDynamicRequestUserAgent = undefined;
    });

    // Frees the fixed `id` of the crawlers built by `makeOneshotCrawler` for the next test.
    const crawlersToDestroy: AdaptivePlaywrightCrawler[] = [];
    afterEach(async () => {
        await Promise.all(crawlersToDestroy.splice(0).map(async (crawler) => crawler.destroy()));
    });

    // Test setup helpers
    const makeOneshotCrawler = async (
        options: Required<Pick<AdaptivePlaywrightCrawlerOptions, 'requestHandler' | 'renderingTypePredictor'>> &
            Partial<AdaptivePlaywrightCrawlerOptions>,
        sources: string[],
    ) => {
        const crawler = new AdaptivePlaywrightCrawler({
            id: 'adaptive-crawler',
            renderingTypeDetectionRatio: 0.1,
            maxConcurrency: 1,
            maxRequestRetries: 0,
            maxRequestsPerCrawl: 1,
            requestList: await RequestList.open({ sources }),
            ...options,
        });
        crawlersToDestroy.push(crawler);
        return crawler;
    };

    const makeRiggedRenderingTypePredictor = (prediction: {
        detectionProbabilityRecommendation: number;
        renderingType: 'clientOnly' | 'static';
    }) => ({
        predict: vi.fn((_request: Request) => prediction),
        storeResult: vi.fn((_request: Request, _renderingType: string) => {}),
    });

    test.each([
        ['/static', 'static'],
        ['/dynamic', 'clientOnly'],
    ] as const)(
        'extendContext is visible to pre/post-navigation hooks and the request handler (%s)',
        async (path, renderingType) => {
            const renderingTypePredictor = makeRiggedRenderingTypePredictor({
                detectionProbabilityRecommendation: 0,
                renderingType,
            });
            const url = new URL(`http://${HOSTNAME}:${port}${path}`);

            const seenIn: Record<string, unknown> = {};

            // Instantiated directly (rather than via `makeOneshotCrawler`) so that the `ContextExtension`
            // generic is inferred from `extendContext` and the hooks/handler see it without casts.
            const crawler = new AdaptivePlaywrightCrawler({
                renderingTypeDetectionRatio: 0.1,
                maxConcurrency: 1,
                maxRequestRetries: 0,
                maxRequestsPerCrawl: 1,
                requestList: await RequestList.open({ sources: [url.toString()] }),
                renderingTypePredictor,
                extendContext: () => ({ injected: 'from-extend-context' }),
                preNavigationHooks: [
                    async (context) => {
                        seenIn.preNavigation = context.injected;
                    },
                ],
                postNavigationHooks: [
                    async (context) => {
                        seenIn.postNavigation = context.injected;
                    },
                ],
                requestHandler: async (context) => {
                    seenIn.requestHandler = context.injected;
                },
            });

            await crawler.run();

            expect(seenIn.preNavigation).toBe('from-extend-context');
            expect(seenIn.postNavigation).toBe('from-extend-context');
            expect(seenIn.requestHandler).toBe('from-extend-context');
        },
    );

    describe('should detect page rendering type', () => {
        test.each([
            ['/static', 'static'],
            ['/dynamic', 'clientOnly'],
        ] as const)('for %s', async (path, expectedType) => {
            const renderingTypePredictor = makeRiggedRenderingTypePredictor({
                detectionProbabilityRecommendation: 1,
                renderingType: 'clientOnly',
            });
            const url = new URL(`http://${HOSTNAME}:${port}${path}`);

            const requestHandler: AdaptivePlaywrightCrawlerOptions['requestHandler'] = vi.fn(
                async ({ pushData, parseWithCheerio }) => {
                    const $ = await parseWithCheerio('h1');
                    await pushData({
                        heading: $('h1').text(),
                    });
                },
            );

            const crawler = await makeOneshotCrawler(
                {
                    requestHandler,
                    renderingTypePredictor,
                },
                [url.toString()],
            );

            await crawler.run();

            // Check the detection result
            expect(renderingTypePredictor.predict).toHaveBeenCalledOnce();
            expect(renderingTypePredictor.predict.mock.lastCall?.[0]).toMatchObject({ url, label: undefined });

            expect(renderingTypePredictor.storeResult).toHaveBeenCalledOnce();
            expect(renderingTypePredictor.storeResult.mock.lastCall?.[0]).toMatchObject({ url, label: undefined });
            expect(renderingTypePredictor.storeResult.mock.lastCall?.[1]).toEqual(expectedType);

            // Check if the request handler was called twice
            expect(requestHandler).toHaveBeenCalledTimes(2);

            // Check if only one item was added to the dataset
            expect((await Dataset.getData()).items).toEqual([{ heading: 'Heading' }]);
        });

        describe('static detection failure handling', () => {
            const makeHttpClient = (respond: () => Promise<Response>) =>
                Object.assign(Object.create(BaseHttpClient.prototype) as BaseHttpClient, {
                    sendRequest: vi.fn(respond),
                });

            const makeStatusResponse = (status: number, body = '', contentType = 'text/html; charset=utf-8') =>
                new ResponseWithUrl(body, {
                    url: `http://${HOSTNAME}:${port}/static`,
                    status,
                    headers: { 'content-type': contentType },
                });

            test.each([
                [
                    'connection reset',
                    () => {
                        throw new Error('read ECONNRESET');
                    },
                    [],
                ],
                [
                    'connection refused',
                    () => {
                        throw new Error('connect ECONNREFUSED 127.0.0.1:80');
                    },
                    [],
                ],
                [
                    'generic fetch failure',
                    () => {
                        throw new TypeError('fetch failed');
                    },
                    [],
                ],
                [
                    'proxy error',
                    () => {
                        throw new Error('Proxy responded with 502 - Bad Gateway');
                    },
                    [],
                ],
                [
                    'http client timeout',
                    () => {
                        class TimeoutError extends Error {}
                        throw new TimeoutError('Request timeout (1000 ms) exceeded.');
                    },
                    [],
                ],
                ['blocked 403 status code', async () => makeStatusResponse(403), ['clientOnly']],
                ['429 without throttling request manager', async () => makeStatusResponse(429), ['clientOnly']],
                ['server error 500 status code', async () => makeStatusResponse(500, 'oops'), ['clientOnly']],
                [
                    'server error 500 with empty JSON body',
                    async () => makeStatusResponse(500, '', 'application/json'),
                    ['clientOnly'],
                ],
                [
                    'server error 500 with malformed JSON body',
                    async () => makeStatusResponse(500, '{invalid', 'application/json'),
                    ['clientOnly'],
                ],
                [
                    'server error 500 with JSON null body',
                    async () => makeStatusResponse(500, 'null', 'application/json'),
                    ['clientOnly'],
                ],
                [
                    'blocked selector when retryOnBlocked is enabled',
                    async () =>
                        makeStatusResponse(
                            200,
                            '<html><body><div id="turnstile-wrapper"><iframe src="https://challenges.cloudflare.com/turnstile"></iframe></div></body></html>',
                        ),
                    ['clientOnly'],
                ],
            ] as const)('%s', async (_label, outcome, expectedStored) => {
                const renderingTypePredictor = makeRiggedRenderingTypePredictor({
                    detectionProbabilityRecommendation: 1,
                    renderingType: 'clientOnly',
                });
                const httpClient = makeHttpClient(async () => outcome());

                const crawler = await makeOneshotCrawler(
                    {
                        renderingTypePredictor,
                        httpClient,
                        retryOnBlocked: true,
                        requestHandler: async ({ pushData }) => {
                            await pushData({ ok: true });
                        },
                    },
                    [`http://${HOSTNAME}:${port}/static`],
                );

                await crawler.run();

                expect(httpClient.sendRequest).toHaveBeenCalledOnce();
                expect(renderingTypePredictor.storeResult.mock.calls.map((call) => call[1])).toEqual(expectedStored);
            });

            test('429 recorded by ThrottlingRequestManager is not stored', async () => {
                const renderingTypePredictor = makeRiggedRenderingTypePredictor({
                    detectionProbabilityRecommendation: 1,
                    renderingType: 'clientOnly',
                });
                const httpClient = makeHttpClient(async () => makeStatusResponse(429));
                const requestManager = new ThrottlingRequestManager({
                    inner: await RequestQueue.open(),
                    domains: [HOSTNAME],
                });

                const crawler = new AdaptivePlaywrightCrawler({
                    id: 'adaptive-crawler-throttled-429',
                    maxConcurrency: 1,
                    maxRequestRetries: 0,
                    maxRequestsPerCrawl: 1,
                    requestManager,
                    httpClient,
                    renderingTypePredictor,
                    requestHandler: async ({ pushData }) => {
                        await pushData({ ok: true });
                    },
                });
                crawlersToDestroy.push(crawler);

                await crawler.addRequests([`http://${HOSTNAME}:${port}/static`]);
                await crawler.run();

                expect(httpClient.sendRequest).toHaveBeenCalledOnce();
                expect(renderingTypePredictor.storeResult).not.toHaveBeenCalled();
            });

            test('additionalHttpErrorStatusCodes failure is stored as clientOnly', async () => {
                const renderingTypePredictor = makeRiggedRenderingTypePredictor({
                    detectionProbabilityRecommendation: 1,
                    renderingType: 'clientOnly',
                });
                const httpClient = makeHttpClient(async () => makeStatusResponse(404, 'Not found'));

                const crawler = await makeOneshotCrawler(
                    {
                        renderingTypePredictor,
                        httpClient,
                        additionalHttpErrorStatusCodes: [404],
                        requestHandler: async ({ pushData }) => {
                            await pushData({ ok: true });
                        },
                    },
                    [`http://${HOSTNAME}:${port}/static`],
                );

                await crawler.run();

                expect(httpClient.sendRequest).toHaveBeenCalledOnce();
                expect(renderingTypePredictor.storeResult.mock.calls.map((call) => call[1])).toEqual(['clientOnly']);
            });

            test('navigation timeout during static detection is not stored', async () => {
                const renderingTypePredictor = makeRiggedRenderingTypePredictor({
                    detectionProbabilityRecommendation: 1,
                    renderingType: 'clientOnly',
                });
                const httpClient = makeHttpClient(async () => {
                    await sleep(1500);
                    return makeStatusResponse(200, '<html><body>ok</body></html>');
                });

                const crawler = await makeOneshotCrawler(
                    {
                        renderingTypePredictor,
                        httpClient,
                        navigationTimeoutSecs: 0.2,
                        requestHandler: async ({ pushData }) => {
                            await pushData({ ok: true });
                        },
                    },
                    [`http://${HOSTNAME}:${port}/static`],
                );

                await crawler.run();

                expect(httpClient.sendRequest).toHaveBeenCalledOnce();
                expect(renderingTypePredictor.storeResult).not.toHaveBeenCalled();
            });

            test('static request handler timeout during detection is not stored', async () => {
                const renderingTypePredictor = makeRiggedRenderingTypePredictor({
                    detectionProbabilityRecommendation: 1,
                    renderingType: 'clientOnly',
                });
                let handlerCalls = 0;
                const router = createAdaptivePlaywrightRouter();
                router.addDefaultHandler(async ({ pushData }) => {
                    handlerCalls++;
                    if (handlerCalls === 2) {
                        await sleep(1500);
                    }
                    await pushData({ ok: true });
                });
                vi.spyOn(router, 'getTimeoutSecs').mockImplementation(() => (handlerCalls === 0 ? 10 : 0.2));

                const crawler = await makeOneshotCrawler(
                    {
                        renderingTypePredictor,
                        requestHandlerTimeoutSecs: 10,
                        requestHandler: router,
                    },
                    [`http://${HOSTNAME}:${port}/static`],
                );

                await crawler.run();

                expect(handlerCalls).toBe(2);
                expect(renderingTypePredictor.storeResult).not.toHaveBeenCalled();
            });

            test('preNavigationHook failing without accessing browser context is not stored', async () => {
                const renderingTypePredictor = makeRiggedRenderingTypePredictor({
                    detectionProbabilityRecommendation: 1,
                    renderingType: 'clientOnly',
                });
                let hookCalls = 0;

                const crawler = await makeOneshotCrawler(
                    {
                        renderingTypePredictor,
                        preNavigationHooks: [
                            async () => {
                                hookCalls++;
                                if (hookCalls === 2) {
                                    throw new Error('Transient hook setup failure');
                                }
                            },
                        ],
                        requestHandler: async ({ pushData }) => {
                            await pushData({ ok: true });
                        },
                    },
                    [`http://${HOSTNAME}:${port}/static`],
                );

                await crawler.run();

                expect(hookCalls).toBe(2);
                expect(renderingTypePredictor.storeResult).not.toHaveBeenCalled();
            });

            test('static handler error is stored as clientOnly', async () => {
                const renderingTypePredictor = makeRiggedRenderingTypePredictor({
                    detectionProbabilityRecommendation: 1,
                    renderingType: 'clientOnly',
                });

                const crawler = await makeOneshotCrawler(
                    {
                        renderingTypePredictor,
                        requestHandler: async (context) => {
                            try {
                                void context.page;
                            } catch {
                                throw new Error('Element not found in static content');
                            }
                            await context.pushData({ ok: true });
                        },
                    },
                    [`http://${HOSTNAME}:${port}/static`],
                );

                await crawler.run();

                expect(renderingTypePredictor.storeResult.mock.calls.map((call) => call[1])).toEqual(['clientOnly']);
            });

            test('preNavigationHook accessing page is stored as clientOnly', async () => {
                const renderingTypePredictor = makeRiggedRenderingTypePredictor({
                    detectionProbabilityRecommendation: 1,
                    renderingType: 'clientOnly',
                });

                const crawler = await makeOneshotCrawler(
                    {
                        renderingTypePredictor,
                        preNavigationHooks: [
                            async (context) => {
                                void context.page!.url();
                            },
                        ],
                        requestHandler: async ({ pushData }) => {
                            await pushData({ ok: true });
                        },
                    },
                    [`http://${HOSTNAME}:${port}/static`],
                );

                await crawler.run();

                expect(renderingTypePredictor.storeResult.mock.calls.map((call) => call[1])).toEqual(['clientOnly']);
            });

            test('postNavigationHook accessing page is stored as clientOnly', async () => {
                const renderingTypePredictor = makeRiggedRenderingTypePredictor({
                    detectionProbabilityRecommendation: 1,
                    renderingType: 'clientOnly',
                });

                const crawler = await makeOneshotCrawler(
                    {
                        renderingTypePredictor,
                        postNavigationHooks: [
                            async (context) => {
                                void context.page!.url();
                            },
                        ],
                        requestHandler: async ({ pushData }) => {
                            await pushData({ ok: true });
                        },
                    },
                    [`http://${HOSTNAME}:${port}/static`],
                );

                await crawler.run();

                expect(renderingTypePredictor.storeResult.mock.calls.map((call) => call[1])).toEqual(['clientOnly']);
            });
        });
    });

    describe('querySelectorOne and querySelectorAll', () => {
        test.each([
            ['/static', 'static'],
            ['/dynamic', 'clientOnly'],
        ] as const)('return first vs. all matched elements (%s)', async (path, renderingType) => {
            const renderingTypePredictor = makeRiggedRenderingTypePredictor({
                detectionProbabilityRecommendation: 0,
                renderingType,
            });
            const url = new URL(`http://${HOSTNAME}:${port}${path}`);

            const requestHandler: AdaptivePlaywrightCrawlerOptions['requestHandler'] = vi.fn(
                async ({ pushData, querySelectorOne, querySelectorAll }) => {
                    const first = await querySelectorOne('a');
                    const all = await querySelectorAll('a');
                    await pushData({ firstCount: first.length, firstText: first.text(), allCount: all.length });
                },
            );

            const crawler = await makeOneshotCrawler(
                {
                    requestHandler,
                    renderingTypePredictor,
                },
                [url.toString()],
            );

            await crawler.run();

            expect((await Dataset.getData()).items).toEqual([{ firstCount: 1, firstText: 'Link 1', allCount: 5 }]);
        });

        test('falls back to the browser when the static run finds nothing', async () => {
            const renderingTypePredictor = makeRiggedRenderingTypePredictor({
                detectionProbabilityRecommendation: 0,
                renderingType: 'static',
            });
            const url = new URL(`http://${HOSTNAME}:${port}/dynamic`);

            const requestHandler: AdaptivePlaywrightCrawlerOptions['requestHandler'] = vi.fn(
                async ({ pushData, querySelectorAll }) => {
                    await pushData({ heading: (await querySelectorAll('h1')).text() });
                },
            );

            const crawler = await makeOneshotCrawler({ requestHandler, renderingTypePredictor }, [url.toString()]);

            await crawler.run();

            expect(requestHandler).toHaveBeenCalledTimes(2);
            expect((await Dataset.getData()).items).toEqual([{ heading: 'Heading' }]);
        });
    });

    describe('fullResultComparator', () => {
        // The `/dynamic` page renders its links only after JS runs, so the static (plain HTTP) run enqueues
        // no links while the browser run enqueues five. The pushed dataset item is constant in both runs.
        const makeCrawler = async (options: Partial<AdaptivePlaywrightCrawlerOptions>) => {
            const renderingTypePredictor = makeRiggedRenderingTypePredictor({
                detectionProbabilityRecommendation: 1, // always run detection
                renderingType: 'clientOnly',
            });
            const url = new URL(`http://${HOSTNAME}:${port}/dynamic`);

            const requestHandler: AdaptivePlaywrightCrawlerOptions['requestHandler'] = vi.fn(
                async ({ pushData, enqueueLinks }) => {
                    await pushData({ heading: 'Heading' }); // identical in both runs
                    await enqueueLinks(); // differs between static (0 links) and browser (5 links)
                },
            );

            const crawler = await makeOneshotCrawler(
                {
                    requestHandler,
                    renderingTypePredictor,
                    // The enqueue budget derived from `maxRequestsPerCrawl` applies to the transaction
                    // journal too (only requests that would really be enqueued are recorded), so the seed
                    // request needs room for its five links. The crawl is stopped right after the seed's
                    // rendering type detection (see below), so the enqueued links are never crawled.
                    maxRequestsPerCrawl: 10,
                    ...options,
                },
                [url.toString()],
            );

            renderingTypePredictor.storeResult.mockImplementation(() => {
                void crawler.stop();
            });

            return { crawler, renderingTypePredictor };
        };

        test('default comparator ignores enqueued links and detects the page as static', async () => {
            const { crawler, renderingTypePredictor } = await makeCrawler({});

            await crawler.run();

            expect(renderingTypePredictor.storeResult).toHaveBeenCalledOnce();
            expect(renderingTypePredictor.storeResult.mock.lastCall?.[1]).toEqual('static');
        });

        test('fullResultComparator takes enqueued links into account and detects the page as clientOnly', async () => {
            const { crawler, renderingTypePredictor } = await makeCrawler({
                resultComparator: fullResultComparator,
            });

            await crawler.run();

            expect(renderingTypePredictor.storeResult).toHaveBeenCalledOnce();
            expect(renderingTypePredictor.storeResult.mock.lastCall?.[1]).toEqual('clientOnly');
        });
    });

    test.each([['static'], ['clientOnly']] as const)(
        'should replay request handler logs (%s)',
        async (renderingType) => {
            const renderingTypePredictor = makeRiggedRenderingTypePredictor({
                detectionProbabilityRecommendation: 0,
                renderingType,
            });
            const url = new URL(`http://${HOSTNAME}:${port}/static`);

            const messages: string[] = [];
            const requestHandler: AdaptivePlaywrightCrawlerOptions['requestHandler'] = vi.fn(async ({ log }) => {
                log.info('handler log message');
            });

            const crawler = await makeOneshotCrawler(
                {
                    requestHandler,
                    renderingTypePredictor,
                    logger: new RecordingLogger(messages),
                },
                [url.toString()],
            );

            await crawler.run();

            expect(requestHandler).toHaveBeenCalled();
            expect(messages).toContain('handler log message');
        },
    );

    test('should not store detection results on non-detection runs', async () => {
        const renderingTypePredictor = makeRiggedRenderingTypePredictor({
            detectionProbabilityRecommendation: 0,
            renderingType: 'static',
        });
        const url = new URL(`http://${HOSTNAME}:${port}/static`);

        const crawler = await makeOneshotCrawler(
            {
                requestHandler: async () => {},
                renderingTypePredictor,
            },
            [url.toString()],
        );

        await crawler.run();

        expect(renderingTypePredictor.predict).toHaveBeenCalledOnce();
        expect(renderingTypePredictor.predict.mock.lastCall?.[0]).toMatchObject({ url, label: undefined });

        expect(renderingTypePredictor.storeResult).not.toHaveBeenCalled();
    });

    test('should retry with browser if result checker returns false', async () => {
        const renderingTypePredictor = makeRiggedRenderingTypePredictor({
            detectionProbabilityRecommendation: 0,
            renderingType: 'static',
        });
        const url = new URL(`http://${HOSTNAME}:${port}/dynamic`);

        const requestHandler: AdaptivePlaywrightCrawlerOptions['requestHandler'] = vi.fn(
            async ({ pushData, parseWithCheerio }) => {
                await pushData({
                    heading: (await parseWithCheerio())('h1').text(),
                });
            },
        );

        const resultChecker: AdaptivePlaywrightCrawlerOptions['resultChecker'] = vi.fn(
            (result) =>
                result.datasetItems.length > 0 &&
                result.datasetItems.every(({ item }: Dictionary) => item.heading?.length > 0),
        );

        const crawler = await makeOneshotCrawler(
            {
                requestHandler,
                renderingTypePredictor,
                resultChecker,
            },
            [url.toString()],
        );

        await crawler.run();

        expect(requestHandler).toHaveBeenCalledTimes(2);
        expect(resultChecker).toHaveBeenCalledTimes(1);
        expect(resultChecker).toHaveBeenCalledWith(expect.anything(), {
            request: expect.objectContaining({ url: url.toString() }),
        });

        expect(crawler.statistics.state).toMatchObject({
            httpOnlyRequestHandlerRuns: 1,
            renderingTypeMispredictions: 1,
            browserRequestHandlerRuns: 1,
        });
        expect(renderingTypePredictor.storeResult).toHaveBeenCalledOnce();
        expect(renderingTypePredictor.storeResult).toHaveBeenCalledWith(
            expect.objectContaining({ url: url.toString() }),
            'clientOnly',
        );
    });

    test('should not store a rendering type when the HTTP-only handler throws', async () => {
        const renderingTypePredictor = makeRiggedRenderingTypePredictor({
            detectionProbabilityRecommendation: 0,
            renderingType: 'static',
        });
        const url = new URL(`http://${HOSTNAME}:${port}/static`);

        // Only the HTTP attempt fails, so the browser run succeeds - an error says nothing about rendering.
        const requestHandler: AdaptivePlaywrightCrawlerOptions['requestHandler'] = vi
            .fn(async () => {})
            .mockRejectedValueOnce(new Error('transient failure'));

        const crawler = await makeOneshotCrawler({ requestHandler, renderingTypePredictor }, [url.toString()]);

        await crawler.run();

        expect(requestHandler).toHaveBeenCalledTimes(2);
        expect(crawler.statistics.state.browserRequestHandlerRuns).toEqual(1);
        expect(renderingTypePredictor.storeResult).not.toHaveBeenCalled();
    });

    test('should track its own fields alongside those of an injected statistics instance', async () => {
        const statistics = new Statistics({
            stateExtension: {
                deserialize: adaptivePlaywrightCrawlerStatisticState.deserialize.extend({
                    productsFound: z.number().default(0),
                }),
            },
        });

        // Instantiated directly (rather than via `makeOneshotCrawler`) so that the `StatisticStateExtension`
        // generic is inferred from the injected instance rather than defaulted by the helper's parameter type.
        const crawler = new AdaptivePlaywrightCrawler({
            statistics,
            renderingTypeDetectionRatio: 0.1,
            maxConcurrency: 1,
            maxRequestRetries: 0,
            maxRequestsPerCrawl: 1,
            requestList: await RequestList.open({
                sources: [new URL(`http://${HOSTNAME}:${port}/static`).toString()],
            }),
            renderingTypePredictor: makeRiggedRenderingTypePredictor({
                detectionProbabilityRecommendation: 0,
                renderingType: 'static',
            }),
            requestHandler: async ({ querySelectorAll }) => {
                statistics.state.productsFound += (await querySelectorAll('h1')).length;
            },
        });

        await crawler.run();

        expect(crawler.statistics.state.productsFound).toEqual(1);
        expect(crawler.statistics.state.httpOnlyRequestHandlerRuns).toEqual(1);
    });

    describe('shouldPropagateError', () => {
        const renderingTypePredictor = makeRiggedRenderingTypePredictor({
            detectionProbabilityRecommendation: 0,
            renderingType: 'static',
        });
        const failedRequestHandler = vi.fn();
        const testError = new Error('HTTP handler failed');
        const requestHandler: AdaptivePlaywrightCrawlerOptions['requestHandler'] = vi.fn(async () => {
            throw testError;
        });

        beforeEach(() => {
            vi.clearAllMocks();
        });

        test('should fall back to browser when shouldPropagateError returns false', async () => {
            const shouldPropagateError = vi.fn(() => false);
            const url = new URL(`http://${HOSTNAME}:${port}/static`);

            const crawler = await makeOneshotCrawler(
                {
                    requestHandler,
                    renderingTypePredictor,
                    shouldPropagateError,
                    failedRequestHandler,
                },
                [url.toString()],
            );

            await crawler.run();

            expect(shouldPropagateError).toHaveBeenCalledOnce();
            expect(shouldPropagateError).toHaveBeenCalledWith(testError, expect.anything());
            expect(requestHandler).toHaveBeenCalledTimes(2);
        });

        test('should propagate error when shouldPropagateError returns true', async () => {
            const shouldPropagateError = vi.fn(() => true);
            const url = new URL(`http://${HOSTNAME}:${port}/static`);

            const crawler = await makeOneshotCrawler(
                {
                    requestHandler,
                    renderingTypePredictor,
                    shouldPropagateError,
                    failedRequestHandler,
                },
                [url.toString()],
            );

            await crawler.run();

            expect(shouldPropagateError).toHaveBeenCalledOnce();
            expect(shouldPropagateError).toHaveBeenCalledWith(testError, expect.anything());
            expect(requestHandler).toHaveBeenCalledTimes(1);
            expect(failedRequestHandler).toHaveBeenCalledOnce();
            expect(failedRequestHandler.mock.calls[0][1]).toBe(testError);
        });
    });

    test.each([['static'], ['clientOnly']] as const)(
        'crawlingContext.addRequests() should add requests correctly (%s)',
        async (renderingType) => {
            const renderingTypePredictor = makeRiggedRenderingTypePredictor({
                detectionProbabilityRecommendation: 0,
                renderingType,
            });
            const url = new URL(`http://${HOSTNAME}:${port}`).toString();

            let requestContext: LoadedContext<AdaptivePlaywrightCrawlerContext> | undefined;
            const requestHandler: AdaptivePlaywrightCrawlerOptions['requestHandler'] = async (context) => {
                const isStartUrl = context.request.url === url;

                if (isStartUrl) await context.addRequests([`${url}/1`]);
                else requestContext = context;
            };

            const crawler = await makeOneshotCrawler(
                { requestHandler, renderingTypePredictor, maxRequestsPerCrawl: 10 },
                [],
            );

            await crawler.run([{ url, crawlDepth: 2 }]);

            assert(requestContext);
            expect(requestContext.request).toMatchObject({ url: `${url}/1`, crawlDepth: 3 });
        },
    );

    describe('should enqueue links correctly', () => {
        test.each([
            ['/static', 'static'],
            ['/dynamic', 'clientOnly'],
        ] as const)('for %s', async (path, renderingType) => {
            const renderingTypePredictor = makeRiggedRenderingTypePredictor({
                detectionProbabilityRecommendation: 0,
                renderingType,
            });
            const url = new URL(`http://${HOSTNAME}:${port}${path}`);
            const enqueuedRequests: Request[] = [];

            const requestHandler: AdaptivePlaywrightCrawlerOptions['requestHandler'] = vi.fn(
                async ({ enqueueLinks, request }) => {
                    if (request.label === 'enqueued-url') {
                        enqueuedRequests.push(request);
                    } else {
                        await enqueueLinks({ label: 'enqueued-url' });
                    }
                },
            );

            const crawler = await makeOneshotCrawler(
                {
                    requestHandler,
                    renderingTypePredictor,
                    maxRequestsPerCrawl: 10,
                },
                [url.toString()],
            );

            await crawler.run();

            const enqueuedUrls = Array.from(enqueuedRequests).map((request) => request.url);
            expect(new Set(enqueuedUrls)).toEqual(
                new Set([
                    `http://${HOSTNAME}:${port}/static?q=1`,
                    `http://${HOSTNAME}:${port}/static?q=2`,
                    `http://${HOSTNAME}:${port}/static?q=3`,
                    `http://${HOSTNAME}:${port}/static?q=4`,
                    `http://${HOSTNAME}:${port}/static?q=5`,
                ]),
            );

            expect(enqueuedRequests[0]).toMatchObject({
                url: enqueuedUrls[0],
                label: 'enqueued-url',
                crawlDepth: 1,
            });
        });

        test.each([
            ['/static', 'static'],
            ['/dynamic', 'clientOnly'],
        ] as const)('extractLinks returns the links without enqueuing them (%s)', async (path, renderingType) => {
            const renderingTypePredictor = makeRiggedRenderingTypePredictor({
                detectionProbabilityRecommendation: 0,
                renderingType,
            });

            const requestHandler: AdaptivePlaywrightCrawlerOptions['requestHandler'] = vi.fn(
                async ({ extractLinks, pushData }) => {
                    await pushData({ links: await extractLinks() });
                },
            );

            const crawler = await makeOneshotCrawler({ requestHandler, renderingTypePredictor }, [
                `http://${HOSTNAME}:${port}${path}`,
            ]);

            await crawler.run();

            expect(requestHandler).toHaveBeenCalledOnce();
            expect((await Dataset.getData()).items).toEqual([
                { links: [1, 2, 3, 4, 5].map((q) => `http://${HOSTNAME}:${port}/static?q=${q}`) },
            ]);
        });

        test.each([['static'], ['clientOnly']] as const)(
            'enqueues nothing when the selector matches nothing (%s)',
            async (renderingType) => {
                const renderingTypePredictor = makeRiggedRenderingTypePredictor({
                    detectionProbabilityRecommendation: 0,
                    renderingType,
                });

                const requestHandler: AdaptivePlaywrightCrawlerOptions['requestHandler'] = vi.fn(
                    async ({ enqueueLinks, pushData }) => {
                        const { addedRequests } = await enqueueLinks({ selector: '.missing' });
                        await pushData({ enqueued: addedRequests.length });
                    },
                );

                const crawler = await makeOneshotCrawler({ requestHandler, renderingTypePredictor }, [
                    `http://${HOSTNAME}:${port}/static`,
                ]);

                await crawler.run();

                expect(requestHandler).toHaveBeenCalledOnce();
                expect((await Dataset.getData()).items).toEqual([{ enqueued: 0 }]);
            },
        );
    });

    test.each([['static'], ['clientOnly']] as const)(
        'should respect the strategy option for enqueueLinks (%s)',
        async (renderingType) => {
            const renderingTypePredictor = makeRiggedRenderingTypePredictor({
                detectionProbabilityRecommendation: 0,
                renderingType,
            });
            const url = new URL(`http://${HOSTNAME}:${port}/external-links`);
            const enqueuedUrls = new Set<string>();
            const visitedUrls = new Set<string>();

            const requestHandler: AdaptivePlaywrightCrawlerOptions['requestHandler'] = vi.fn(
                async ({ enqueueLinks, request }) => {
                    visitedUrls.add(request.loadedUrl);

                    if (!request.label) {
                        const result = await enqueueLinks({
                            label: 'enqueued-url',
                            strategy: 'same-hostname',
                        });

                        for (const addedRequest of result.addedRequests) {
                            enqueuedUrls.add(addedRequest.uniqueKey);
                        }
                    }
                },
            );

            const crawler = await makeOneshotCrawler(
                {
                    requestHandler,
                    renderingTypePredictor,
                    maxRequestsPerCrawl: 10,
                },
                [url.toString()],
            );

            await crawler.run();

            expect(new Set(visitedUrls)).toEqual(new Set([`http://${HOSTNAME}:${port}/external-links`]));
            expect(new Set(enqueuedUrls)).toEqual(new Set([`http://${HOSTNAME}:${port}/external-redirect`]));
        },
    );

    test.each([['static'], ['clientOnly']] as const)('response body is readable (%s)', async (renderingType) => {
        const renderingTypePredictor = makeRiggedRenderingTypePredictor({
            detectionProbabilityRecommendation: 0,
            renderingType,
        });
        const url = `http://${HOSTNAME}:${port}/static`;

        const requestHandler: AdaptivePlaywrightCrawlerOptions['requestHandler'] = vi.fn(
            async ({ response, pushData }) => {
                await pushData({ url: response.url, hasHeading: (await response.text()).includes('<h1>Heading</h1>') });
            },
        );

        const crawler = await makeOneshotCrawler({ requestHandler, renderingTypePredictor }, [url]);

        await crawler.run();

        expect(requestHandler).toHaveBeenCalledOnce();
        expect((await Dataset.getData()).items).toEqual([{ url, hasHeading: true }]);
    });

    test('browser response without a readable body falls back to the rendered page', async () => {
        const renderingTypePredictor = makeRiggedRenderingTypePredictor({
            detectionProbabilityRecommendation: 0,
            renderingType: 'clientOnly',
        });

        const requestHandler: AdaptivePlaywrightCrawlerOptions['requestHandler'] = vi.fn(
            async ({ response, pushData }) => {
                await pushData({
                    status: response.status,
                    hasHeading: (await response.text()).includes('<h1>Heading</h1>'),
                });
            },
        );

        const crawler = await makeOneshotCrawler({ requestHandler, renderingTypePredictor }, [
            `http://${HOSTNAME}:${port}/multiple-choices`,
        ]);

        await crawler.run();

        expect(requestHandler).toHaveBeenCalledOnce();
        expect((await Dataset.getData()).items).toEqual([{ status: 300, hasHeading: true }]);
    });

    test.each(['static', 'clientOnly'] as const)(
        'runs the handler for a skipNavigation request (%s)',
        async (renderingType) => {
            const renderingTypePredictor = makeRiggedRenderingTypePredictor({
                detectionProbabilityRecommendation: 0,
                renderingType,
            });

            const responseErrors: string[] = [];
            const crawler = await makeOneshotCrawler(
                {
                    requestHandler: async (context) => {
                        try {
                            void context.response.status;
                        } catch (error) {
                            responseErrors.push((error as Error).message);
                        }
                    },
                    renderingTypePredictor,
                    requestList: await RequestList.open({
                        sources: [{ url: `http://${HOSTNAME}:${port}/static`, skipNavigation: true }],
                    }),
                },
                [],
            );

            await crawler.run();

            expect(responseErrors).toEqual([expect.stringContaining('`skipNavigation` was used')]);
        },
    );

    test.each(['chromium', 'firefox'] as const)('browser response keeps repeated headers (%s)', async (browser) => {
        const renderingTypePredictor = makeRiggedRenderingTypePredictor({
            detectionProbabilityRecommendation: 0,
            renderingType: 'clientOnly',
        });
        const url = `http://${HOSTNAME}:${port}/repeated-headers`;

        const requestHandler: AdaptivePlaywrightCrawlerOptions['requestHandler'] = vi.fn(
            async ({ response, pushData }) => {
                await pushData({
                    setCookie: response.headers.getSetCookie(),
                    repeated: response.headers.get('x-repeated'),
                });
            },
        );

        const crawler = await makeOneshotCrawler(
            {
                requestHandler,
                renderingTypePredictor,
                browserOptions: { launchContext: { launcher: playwright[browser] } },
            },
            [url],
        );

        await crawler.run();

        expect(requestHandler).toHaveBeenCalledOnce();
        expect((await Dataset.getData()).items).toEqual([
            { setCookie: ['a=1; Path=/', 'b=2; Path=/'], repeated: 'first, second' },
        ]);
    });

    test('should persist crawler state', async () => {
        const renderingTypePredictor = makeRiggedRenderingTypePredictor({
            detectionProbabilityRecommendation: 0,
            renderingType: 'static',
        });

        const requestHandler: AdaptivePlaywrightCrawlerOptions['requestHandler'] = vi.fn(async ({ useState }) => {
            const state = await useState({ count: 0 });
            state.count += 1;
        });

        const crawler = await makeOneshotCrawler(
            {
                requestHandler,
                renderingTypePredictor,
                maxRequestsPerCrawl: 3,
            },
            [
                `http://${HOSTNAME}:${port}/static?q=1`,
                `http://${HOSTNAME}:${port}/static?q=2`,
                `http://${HOSTNAME}:${port}/static?q=3`,
            ],
        );

        await crawler.run();
        // Reading through the KeyValueStore frontend parses the JSON value for us.
        expect(await (await KeyValueStore.open()).getValue('CRAWLEE_STATE_adaptive-crawler')).toEqual({ count: 3 });
    });

    describe('writes of a discarded attempt', () => {
        test('a rejected HTTP-only attempt does not affect retries of the browser attempt', async () => {
            // The HTTP crawler rejects the content type with `request.noRetry = true` before the handler runs.
            const renderingTypePredictor = makeRiggedRenderingTypePredictor({
                detectionProbabilityRecommendation: 0,
                renderingType: 'static',
            });

            const requestHandler = vi.fn(async () => {
                if (requestHandler.mock.calls.length === 1) throw new Error('a transient failure');
            });
            const failedRequestHandler = vi.fn();

            const crawler = await makeOneshotCrawler(
                { requestHandler, renderingTypePredictor, failedRequestHandler, maxRequestRetries: 1 },
                [`http://${HOSTNAME}:${port}/plain`],
            );
            await crawler.run();

            expect(requestHandler).toHaveBeenCalledTimes(2);
            expect(failedRequestHandler).not.toHaveBeenCalled();
        });

        test('request and state writes of a failed HTTP-only attempt are not visible to the browser attempt', async () => {
            const renderingTypePredictor = makeRiggedRenderingTypePredictor({
                detectionProbabilityRecommendation: 0,
                renderingType: 'static',
            });

            const seenUserData: Dictionary[] = [];
            const requestHandler: AdaptivePlaywrightCrawlerOptions['requestHandler'] = vi.fn(
                async ({ request, useState }) => {
                    seenUserData.push({ ...request.userData });
                    const state = await useState({ count: 0, visited: [] as string[] });
                    state.count++;
                    state.visited.push(request.url);
                    request.userData.attempts = (request.userData.attempts ?? 0) + 1;
                    request.label = 'touched';
                    if (seenUserData.length === 1) throw new Error('a transient failure');
                },
            );

            const crawler = await makeOneshotCrawler({ requestHandler, renderingTypePredictor }, [
                `http://${HOSTNAME}:${port}/static`,
            ]);
            await crawler.run();

            expect(seenUserData).toEqual([{}, {}]);
            expect(await (await KeyValueStore.open()).getValue('CRAWLEE_STATE_adaptive-crawler')).toEqual({
                count: 1,
                visited: [`http://${HOSTNAME}:${port}/static`],
            });
        });

        test('request writes made during a failed browser attempt are visible to the retry', async () => {
            const renderingTypePredictor = makeRiggedRenderingTypePredictor({
                detectionProbabilityRecommendation: 0,
                renderingType: 'clientOnly',
            });

            const seenAttempts: unknown[] = [];
            const requestHandler: AdaptivePlaywrightCrawlerOptions['requestHandler'] = vi.fn(async ({ request }) => {
                seenAttempts.push(request.userData.attempt);
                request.userData.attempt = seenAttempts.length;
                if (seenAttempts.length === 1) throw new Error('a transient failure');
            });

            const crawler = await makeOneshotCrawler({ requestHandler, renderingTypePredictor, maxRequestRetries: 1 }, [
                `http://${HOSTNAME}:${port}/static`,
            ]);
            await crawler.run();

            expect(seenAttempts).toEqual([undefined, 1]);
        });

        test('the detection rerun (HTTP) sees the live state in case the browser attempt never read it', async () => {
            const renderingTypePredictor = makeRiggedRenderingTypePredictor({
                detectionProbabilityRecommendation: 1,
                renderingType: 'clientOnly',
            });
            await (await KeyValueStore.open()).setValue('CRAWLEE_STATE_adaptive-crawler', { seeded: true });

            const seen: Dictionary[] = [];
            const requestHandler: AdaptivePlaywrightCrawlerOptions['requestHandler'] = async (context) => {
                // `page` throws in the HTTP-only run; the browser run never touches the state.
                try {
                    void context.page;
                    return;
                } catch {}

                const state = await context.useState<Dictionary>({ fresh: true });
                seen.push({ ...state });
                state.rerun = true;
                seen.push({ ...(await context.useState({ fresh: true })) });
            };

            const crawler = await makeOneshotCrawler({ requestHandler, renderingTypePredictor }, [
                `http://${HOSTNAME}:${port}/static`,
            ]);
            await crawler.run();

            expect(seen).toEqual([{ seeded: true }, { seeded: true, rerun: true }]);
            expect(await (await KeyValueStore.open()).getValue('CRAWLEE_STATE_adaptive-crawler')).toEqual({
                seeded: true,
            });
        });

        test('the detection rerun (HTTP) sees the request as it was before the browser attempt', async () => {
            const renderingTypePredictor = makeRiggedRenderingTypePredictor({
                detectionProbabilityRecommendation: 1,
                renderingType: 'clientOnly',
            });

            const seenUserData: Dictionary[] = [];
            let browserRequest: Request | undefined;
            const requestHandler: AdaptivePlaywrightCrawlerOptions['requestHandler'] = async (context) => {
                seenUserData.push({ ...context.request.userData });
                context.request.userData.attempts = (context.request.userData.attempts ?? 0) + 1;
                try {
                    void context.page;
                    browserRequest = context.request;
                } catch {}
            };

            const url = `http://${HOSTNAME}:${port}/static`;
            const crawler = await makeOneshotCrawler(
                {
                    requestHandler,
                    renderingTypePredictor,
                    requestList: await RequestList.open({ sources: [{ url, userData: { seeded: true } }] }),
                },
                [],
            );
            await crawler.run();

            expect(seenUserData).toEqual([{ seeded: true }, { seeded: true }]);
            expect(browserRequest?.userData).toEqual({ seeded: true, attempts: 1 });
        });

        test('the detection rerun (HTTP) does not see what the browser attempt wrote in afterStorageCommit', async () => {
            const renderingTypePredictor = makeRiggedRenderingTypePredictor({
                detectionProbabilityRecommendation: 1,
                renderingType: 'clientOnly',
            });

            const seen: Dictionary[] = [];
            const requestHandler: AdaptivePlaywrightCrawlerOptions['requestHandler'] = async ({
                request,
                useState,
                afterStorageCommit,
            }) => {
                const state = await useState<Dictionary>();
                seen.push({ state: { ...state }, userData: { ...request.userData } });
                afterStorageCommit(() => {
                    state.stored = true;
                    request.userData.stored = true;
                });
            };

            const crawler = await makeOneshotCrawler({ requestHandler, renderingTypePredictor }, [
                `http://${HOSTNAME}:${port}/static`,
            ]);
            await crawler.run();

            expect(seen).toEqual([
                { state: {}, userData: {} },
                { state: {}, userData: {} },
            ]);
            expect(await (await KeyValueStore.open()).getValue('CRAWLEE_STATE_adaptive-crawler')).toEqual({
                stored: true,
            });
        });

        test('the detection rerun (HTTP) discards what its deferred cleanups write after it fails', async () => {
            const renderingTypePredictor = makeRiggedRenderingTypePredictor({
                detectionProbabilityRecommendation: 1,
                renderingType: 'clientOnly',
            });

            const requestHandler: AdaptivePlaywrightCrawlerOptions['requestHandler'] = async (context) => {
                try {
                    void context.page;
                } catch {
                    // The HTTP-only detection rerun - its writes, those of its cleanups included, are discarded.
                    context.registerDeferredCleanup(async () => {
                        await context.pushData({ run: 'detection' });
                    });
                    throw new Error('HTTP-only attempt failed');
                }

                await context.pushData({ run: 'browser' });
            };

            const crawler = await makeOneshotCrawler({ requestHandler, renderingTypePredictor }, [
                `http://${HOSTNAME}:${port}/static`,
            ]);
            await crawler.run();

            expect((await Dataset.getData()).items).toEqual([{ run: 'browser' }]);
        });
    });

    test('should return deeply equal but not identical state objects across handler runs', async () => {
        // Force detection to happen
        const renderingTypePredictor = makeRiggedRenderingTypePredictor({
            detectionProbabilityRecommendation: 1,
            renderingType: 'clientOnly',
        });

        // We'll store state references to compare them later
        const stateReferences: any[] = [];

        const requestHandler: AdaptivePlaywrightCrawlerOptions['requestHandler'] = vi.fn(async ({ useState }) => {
            const state = await useState({ data: { nested: { value: 42 } } });
            stateReferences.push(JSON.parse(JSON.stringify(state)));
            state.randomNumber = Math.random();
        });

        // Run the crawler
        const crawler = await makeOneshotCrawler(
            {
                requestHandler,
                renderingTypePredictor,
            },
            [`http://${HOSTNAME}:${port}/static`],
        );

        await crawler.run();

        // The request handler should have run twice (once in browser, once in HTTP-only mode for detection)
        expect(requestHandler).toHaveBeenCalledTimes(2);
        expect(stateReferences).toHaveLength(2);

        // The state objects should be deeply equal (same values)
        expect(stateReferences[0]).toEqual(stateReferences[1]);

        // But they should not be the same object instance (different references)
        // This is important to ensure that state objects are properly cloned between handler runs
        // and that modifications to one state object don't affect others
        expect(stateReferences[0]).not.toBe(stateReferences[1]);
    });

    test('should persist key-value store changes', async () => {
        const renderingTypePredictor = makeRiggedRenderingTypePredictor({
            detectionProbabilityRecommendation: 0,
            renderingType: 'static',
        });

        const requestHandler: AdaptivePlaywrightCrawlerOptions['requestHandler'] = vi.fn(
            async ({ request, getKeyValueStore }) => {
                const store = await getKeyValueStore();
                const search = new URLSearchParams(new URL(request.url).search);
                store.setValue(search.get('q'), { content: 42 });
            },
        );

        const crawler = await makeOneshotCrawler(
            {
                requestHandler,
                renderingTypePredictor,
                maxRequestsPerCrawl: 3,
            },
            [
                `http://${HOSTNAME}:${port}/static?q=1`,
                `http://${HOSTNAME}:${port}/static?q=2`,
                `http://${HOSTNAME}:${port}/static?q=3`,
            ],
        );

        await crawler.run();

        const store = await KeyValueStore.open();

        await expect(store.getValue('1')).resolves.toEqual({ content: 42 });
        await expect(store.getValue('2')).resolves.toEqual({ content: 42 });
        await expect(store.getValue('3')).resolves.toEqual({ content: 42 });
    });

    test('should reject transactionalStorage: false at construction', () => {
        expect(
            () =>
                new AdaptivePlaywrightCrawler({
                    transactionalStorage: false,
                    requestHandler: async () => {},
                }),
        ).toThrow(/requires transactional storage/);
    });

    test('should name transactionalStorage in the validation error', () => {
        expect(
            () =>
                new AdaptivePlaywrightCrawler({
                    // @ts-expect-error invalid value on purpose
                    transactionalStorage: 'yes',
                    requestHandler: async () => {},
                }),
        ).toThrow('at `transactionalStorage` in `AdaptivePlaywrightCrawlerOptions`');
    });

    test('should capture direct key-value store manipulation and commit it with the winning attempt', async () => {
        const renderingTypePredictor = makeRiggedRenderingTypePredictor({
            detectionProbabilityRecommendation: 0,
            renderingType: 'static',
        });

        const requestHandler: AdaptivePlaywrightCrawlerOptions['requestHandler'] = vi.fn(async () => {
            const store = await KeyValueStore.open();
            await store.setValue('1', { content: 42 });
        });

        const failedRequestHandler = vi.fn();

        const crawler = await makeOneshotCrawler(
            {
                requestHandler,
                renderingTypePredictor,
                maxRequestsPerCrawl: 3,
                maxRequestRetries: 0,
                failedRequestHandler,
            },
            [`http://${HOSTNAME}:${port}/static`],
        );

        await crawler.run();
        expect(failedRequestHandler).not.toHaveBeenCalled();

        const store = await KeyValueStore.open();
        expect(await store.getValue('1')).toEqual({ content: 42 });
    });

    test('should run afterStorageCommit callbacks only for the committed attempt', async () => {
        // Always detect: the browser attempt is committed, then a static attempt runs purely for the
        // comparison and is discarded. So the handler runs twice for one request.
        const renderingTypePredictor = makeRiggedRenderingTypePredictor({
            detectionProbabilityRecommendation: 1,
            renderingType: 'clientOnly',
        });

        let handlerRuns = 0;
        const committed: number[] = [];

        const requestHandler: AdaptivePlaywrightCrawlerOptions['requestHandler'] = async ({
            pushData,
            afterStorageCommit,
        }) => {
            const run = ++handlerRuns;
            await pushData({ run });
            afterStorageCommit(() => {
                committed.push(run);
            });
        };

        const crawler = await makeOneshotCrawler(
            {
                requestHandler,
                renderingTypePredictor,
                maxRequestsPerCrawl: 1,
                maxRequestRetries: 0,
            },
            [`http://${HOSTNAME}:${port}/static`],
        );

        await crawler.run();

        expect(handlerRuns).toBe(2);
        expect(committed).toEqual([1]);
        expect((await Dataset.getData()).items).toEqual([{ run: 1 }]);
    });

    test('should not retry a request whose afterStorageCommit callback threw after a commit', async () => {
        const renderingTypePredictor = makeRiggedRenderingTypePredictor({
            detectionProbabilityRecommendation: 0,
            renderingType: 'static',
        });

        let handlerRuns = 0;
        const failedRequestHandler = vi.fn();

        const requestHandler: AdaptivePlaywrightCrawlerOptions['requestHandler'] = async ({
            pushData,
            afterStorageCommit,
        }) => {
            handlerRuns++;
            await pushData({ run: handlerRuns });
            afterStorageCommit(() => {
                throw new Error('bookkeeping failed');
            });
        };

        const crawler = await makeOneshotCrawler(
            {
                requestHandler,
                renderingTypePredictor,
                maxRequestsPerCrawl: 1,
                maxRequestRetries: 3,
                failedRequestHandler,
            },
            [`http://${HOSTNAME}:${port}/static`],
        );

        await crawler.run();

        expect(handlerRuns).toBe(1);
        expect(failedRequestHandler).toHaveBeenCalledTimes(1);
        expect((await Dataset.getData()).items).toEqual([{ run: 1 }]);
    });

    test('runs deferred cleanups one at a time, newest first, without failing the request on a cleanup error', async () => {
        const renderingTypePredictor = makeRiggedRenderingTypePredictor({
            detectionProbabilityRecommendation: 0,
            renderingType: 'static',
        });

        const events: string[] = [];
        const failedRequestHandler = vi.fn();

        const requestHandler: AdaptivePlaywrightCrawlerOptions['requestHandler'] = async ({
            pushData,
            registerDeferredCleanup,
        }) => {
            await pushData({ ok: true });
            registerDeferredCleanup(async () => {
                events.push('first');
            });
            registerDeferredCleanup(async () => {
                events.push('second');
                throw new Error('cleanup failed');
            });
            // Yields mid-cleanup, so concurrent execution would interleave the others between start and end.
            registerDeferredCleanup(async () => {
                events.push('third:start');
                await Promise.resolve();
                events.push('third:end');
            });
        };

        const crawler = await makeOneshotCrawler(
            { requestHandler, renderingTypePredictor, maxRequestRetries: 3, failedRequestHandler },
            [`http://${HOSTNAME}:${port}/static`],
        );

        await crawler.run();

        expect(events).toEqual(['third:start', 'third:end', 'second', 'first']);
        expect(failedRequestHandler).not.toHaveBeenCalled();
        expect((await Dataset.getData()).items).toEqual([{ ok: true }]);
    });

    test('closes the page only after the deferred cleanups of a browser attempt', async () => {
        const renderingTypePredictor = makeRiggedRenderingTypePredictor({
            detectionProbabilityRecommendation: 0,
            renderingType: 'clientOnly',
        });

        let pageClosedInCleanup: boolean | undefined;

        const requestHandler: AdaptivePlaywrightCrawlerOptions['requestHandler'] = async ({
            page,
            registerDeferredCleanup,
        }) => {
            registerDeferredCleanup(async () => {
                pageClosedInCleanup = page.isClosed();
            });
        };

        const crawler = await makeOneshotCrawler({ requestHandler, renderingTypePredictor }, [
            `http://${HOSTNAME}:${port}/dynamic`,
        ]);

        await crawler.run();

        expect(pageClosedInCleanup).toBe(false);
    });

    test('hands a timed-out browser attempt to the error handlers, then closes its page without waiting for its request handler', async () => {
        const renderingTypePredictor = makeRiggedRenderingTypePredictor({
            detectionProbabilityRecommendation: 0,
            renderingType: 'clientOnly',
        });

        let pageClosed: Promise<boolean> | undefined;
        let pageOpenInFailedRequestHandler: boolean | undefined;

        const crawler = await makeOneshotCrawler(
            {
                renderingTypePredictor,
                requestHandlerTimeoutSecs: 3,
                // Returns only once the page is closed, so `run()` would hang if closing it waited for the handler.
                requestHandler: async ({ page }) => {
                    pageClosed = new Promise((resolve) => {
                        page.once('close', () => resolve(true));
                    });
                    await pageClosed;
                },
                failedRequestHandler: async ({ page }) => {
                    pageOpenInFailedRequestHandler = page?.isClosed() === false;
                },
            },
            [`http://${HOSTNAME}:${port}/static`],
        );

        await crawler.run();

        expect(pageOpenInFailedRequestHandler).toBe(true);
        expect(await pageClosed).toBe(true);
    });

    test('exposes the downloads of a failed browser attempt to errorHandler', async () => {
        const renderingTypePredictor = makeRiggedRenderingTypePredictor({
            detectionProbabilityRecommendation: 0,
            renderingType: 'clientOnly',
        });

        let downloadedContents: string[] | undefined;

        const crawler = await makeOneshotCrawler(
            {
                renderingTypePredictor,
                maxRequestRetries: 1,
                requestHandler: async () => {},
                errorHandler: async (context) => {
                    const downloads = (await (context as Partial<PlaywrightCrawlingContext>).listDownloads?.()) ?? [];
                    downloadedContents = await Promise.all(
                        downloads.map(async (download) => readFile(await download.path(), 'utf8')),
                    );
                },
            },
            [`http://${HOSTNAME}:${port}/download`],
        );

        await crawler.run();

        expect(downloadedContents).toEqual(['%PDF-1.4']);
    });

    test('should persist RenderingTypePredictor state on PERSIST_STATE events', async () => {
        const requestHandler: AdaptivePlaywrightCrawlerOptions['requestHandler'] = vi.fn(async ({ pushData }) => {
            await pushData({ content: 'test data' });
        });

        // Use a real RenderingTypePredictor instead of the mocked one. An injected predictor is borrowed -
        // the crawler never initializes it, so restoring its persisted state is up to us.
        const renderingTypePredictor = new RenderingTypePredictor({ detectionRatio: 1 });
        await renderingTypePredictor.initialize();

        const crawler = await makeOneshotCrawler(
            {
                requestHandler,
                renderingTypePredictor,
            },
            [`http://${HOSTNAME}:${port}/static`],
        );

        // Run the crawler - this will potentially store rendering type detection results
        await crawler.run();

        // Now emit a PERSIST_STATE event to trigger state persistence
        const events = serviceLocator.getEventManager();
        events.emit(EventType.PERSIST_STATE);

        // Wait a bit for the event to be processed
        await sleep(100);

        // Verify that the regression model was actually saved to the key-value store
        const store = await KeyValueStore.open();
        const storedState = await store.getValue(`CRAWLEE_RENDERING_TYPE_PREDICTOR_STATE_${renderingTypePredictor.id}`);
        expect(storedState).toHaveProperty('logreg');

        // Test that the persisted state can be successfully restored
        // by creating a new RenderingTypePredictor and seeing if it initializes without error
        const newPredictor = new RenderingTypePredictor({
            detectionRatio: 0.1,
            persistenceOptions: {
                persistStateKey: `CRAWLEE_RENDERING_TYPE_PREDICTOR_STATE_${renderingTypePredictor.id}`,
            },
        });

        // This should not throw since we've persisted valid state
        await expect(newPredictor.initialize()).resolves.not.toThrow();
    });

    describe('rendering type predictor lifecycle', () => {
        const requestHandler: AdaptivePlaywrightCrawlerOptions['requestHandler'] = async ({ pushData }) => {
            await pushData({ content: 'test data' });
        };

        test('initializes the default predictor it built itself', async () => {
            const crawler = new AdaptivePlaywrightCrawler({
                id: 'own-predictor',
                requestHandler,
                // No `renderingTypePredictor` - the crawler builds (and therefore owns) its own.
                renderingTypeDetectionRatio: 1,
                maxConcurrency: 1,
                maxRequestRetries: 0,
                maxRequestsPerCrawl: 1,
                requestList: await RequestList.open({ sources: [`http://${HOSTNAME}:${port}/static`] }),
            });

            await crawler.run();

            // Persistence only happens for an initialized predictor, so a stored state proves the crawler
            // did initialize the predictor it owns.
            serviceLocator.getEventManager().emit(EventType.PERSIST_STATE);
            await sleep(100);

            const store = await KeyValueStore.open();
            // The crawler passes its `id` to the predictor it builds.
            await expect(
                store.getValue<string>('CRAWLEE_RENDERING_TYPE_PREDICTOR_STATE_own-predictor'),
            ).resolves.not.toBeNull();
        });

        test('tears down the predictor it built itself', async () => {
            const crawler = new AdaptivePlaywrightCrawler({
                requestHandler,
                renderingTypeDetectionRatio: 1,
                maxConcurrency: 1,
                maxRequestRetries: 0,
                maxRequestsPerCrawl: 1,
                requestList: await RequestList.open({ sources: [`http://${HOSTNAME}:${port}/static`] }),
            });

            await crawler.run();

            // The predictor keeps a PERSIST_STATE listener from the moment it is initialized, so a leftover
            // listener after the run means the owned predictor was never torn down.
            expect(serviceLocator.getEventManager().listenerCount(EventType.PERSIST_STATE)).toBe(0);
        });

        test('does not initialize or tear down an injected predictor', async () => {
            const renderingTypePredictor = {
                ...makeRiggedRenderingTypePredictor({
                    detectionProbabilityRecommendation: 0,
                    renderingType: 'static',
                }),
                // Not part of the predictor contract the crawler depends on - a borrowed instance is set up (and
                // disposed of) by whoever created it, so the crawler must keep its hands off.
                initialize: vi.fn(async () => {}),
                teardown: vi.fn(async () => {}),
            };

            const crawler = await makeOneshotCrawler({ requestHandler, renderingTypePredictor }, [
                `http://${HOSTNAME}:${port}/static`,
            ]);

            await crawler.run();

            expect(renderingTypePredictor.predict).toHaveBeenCalledOnce();
            expect(renderingTypePredictor.initialize).not.toHaveBeenCalled();
            expect(renderingTypePredictor.teardown).not.toHaveBeenCalled();
        });
    });

    test('validates userData against the router schema when adding requests', async () => {
        const router = createAdaptivePlaywrightRouter({ DETAIL: z.object({ id: z.string() }) });
        router.addHandler('DETAIL', async () => {});

        const crawler = new AdaptivePlaywrightCrawler({ requestHandler: router });

        await expect(
            crawler.addRequests([{ url: 'https://example.com/a', label: 'DETAIL', userData: { id: 123 } }] as never),
        ).rejects.toThrow(RequestValidationError);
    });

    test('reserves a request for the longest route timeout override', async () => {
        const requestQueue = await RequestQueue.open(`rq-adaptive-${Math.random() * 10000}`);
        const hintSpy = vitest.spyOn(requestQueue, 'setExpectedRequestProcessingTime');

        const router = createAdaptivePlaywrightRouter();
        router.addHandler('LIST', async () => {}, { requestHandlerTimeoutSecs: 300 });

        const crawler = new AdaptivePlaywrightCrawler({ requestQueue, requestHandler: router });
        await crawler.getRequestManager();

        const maxHint = Math.max(...hintSpy.mock.calls.map((call) => call[0]));
        expect(maxHint).toBeGreaterThanOrEqual(300);
    });

    test('proxied logger supports non-intercepted methods accessing private #-fields without throwing', async () => {
        let warningCalled = false;
        const requestHandler: AdaptivePlaywrightCrawlerOptions['requestHandler'] = async ({ log }) => {
            // Calling log.warning calls BaseCrawleeLogger methods reading #-fields (#options, #warningsLogged)
            expect(() => log.warning('test warning message')).not.toThrow();
            warningCalled = true;
        };

        const crawler = await makeOneshotCrawler(
            {
                requestHandler,
                renderingTypePredictor: makeRiggedRenderingTypePredictor({
                    renderingType: 'clientOnly',
                    detectionProbabilityRecommendation: 0,
                }),
            },
            [`http://${HOSTNAME}:${port}/static`],
        );

        await crawler.run();
        expect(warningCalled).toBe(true);
    });

    describe('navigation timeout of the HTTP-only attempt', () => {
        const runSlowStaticRequest = async (options: Partial<AdaptivePlaywrightCrawlerOptions>) => {
            const outcomes: string[] = [];
            const crawler = await makeOneshotCrawler(
                {
                    navigationTimeoutSecs: 1,
                    renderingTypePredictor: makeRiggedRenderingTypePredictor({
                        renderingType: 'static',
                        detectionProbabilityRecommendation: 0,
                    }),
                    // Surface the HTTP-only attempt's error instead of falling back to a browser.
                    shouldPropagateError: () => true,
                    requestHandler: async () => {
                        outcomes.push('handled');
                    },
                    failedRequestHandler: async (_context, error) => {
                        outcomes.push(error.message);
                    },
                    ...options,
                },
                [`http://${HOSTNAME}:${port}/slow`],
            );
            await crawler.run();
            return outcomes;
        };

        test('honors navigationTimeoutSecs', async () => {
            expect(await runSlowStaticRequest({})).toEqual(['Navigation timed out after 1 seconds.']);
        });

        test('can be extended from a pre-navigation hook', async () => {
            const outcomes = await runSlowStaticRequest({
                preNavigationHooks: [async ({ extendTimeout }) => extendTimeout(5)],
            });

            expect(outcomes).toEqual(['handled']);
        });
    });

    test('forwards browser options to the inner PlaywrightCrawler', () => {
        // `headless` can only collide with `browserPool` in the strict-object validation of the inner
        // `PlaywrightCrawler` if both options actually reached it - proving the options are wired through.
        expect(
            () =>
                new AdaptivePlaywrightCrawler({
                    browserOptions: { browserPool: playwrightBrowserPool(), headless: false },
                }),
        ).toThrow('PlaywrightCrawler: `headless` cannot be combined with `browserPool`');
    });

    test('forwards HTTP options to the inner CheerioCrawler', async () => {
        const captured: (boolean | undefined)[] = [];
        const fetchClient = new FetchHttpClient();
        // Carries the BaseHttpClient prototype so the crawler's `z.instanceof` validation accepts it.
        const capturingClient = Object.assign(Object.create(BaseHttpClient.prototype) as BaseHttpClient, {
            sendRequest: async (request: globalThis.Request, options?: { ignoreTlsErrors?: boolean }) => {
                captured.push(options?.ignoreTlsErrors);
                return fetchClient.sendRequest(request, options);
            },
        });
        const requestHandler = vi.fn();

        const crawler = await makeOneshotCrawler(
            {
                httpClient: capturingClient,
                ignoreTlsErrors: true,
                httpOptions: { additionalMimeTypes: ['text/plain'] },
                renderingTypePredictor: makeRiggedRenderingTypePredictor({
                    renderingType: 'static',
                    detectionProbabilityRecommendation: 0,
                }),
                // Surface the HTTP-only attempt's error instead of falling back to a browser.
                shouldPropagateError: () => true,
                requestHandler,
            },
            [`http://${HOSTNAME}:${port}/plain`],
        );
        await crawler.run();

        expect(requestHandler).toHaveBeenCalledTimes(1);
        expect(captured).toEqual([true]);
    });

    test.each([
        [true, 'handled'],
        [false, 'failed'],
    ])('ignoreTlsErrors: %s reaches the browser attempt', async (ignoreTlsErrors, expected) => {
        const pems = await generate([{ name: 'commonName', value: 'localhost' }], { keyType: 'ec' });
        const httpsServer = createHttpsServer({ key: pems.private, cert: pems.cert }, (_req, res) => {
            res.writeHead(200, { 'content-type': 'text/html' }).end('<html><body>ok</body></html>');
        });
        await once(httpsServer.listen(0), 'listening');

        const outcomes: string[] = [];
        try {
            const crawler = await makeOneshotCrawler(
                {
                    ignoreTlsErrors,
                    renderingTypePredictor: makeRiggedRenderingTypePredictor({
                        renderingType: 'clientOnly',
                        detectionProbabilityRecommendation: 0,
                    }),
                    requestHandler: async () => {
                        outcomes.push('handled');
                    },
                    failedRequestHandler: async () => {
                        outcomes.push('failed');
                    },
                },
                [`https://localhost:${(httpsServer.address() as AddressInfo).port}/`],
            );
            await crawler.run();
        } finally {
            httpsServer.close();
        }

        expect(outcomes).toEqual([expected]);
    });

    test.each([
        ['browserPool', { browserPool: playwrightBrowserPool() }],
        ['remoteBrowser', { remoteBrowser: { endpoint: 'ws://localhost:1' } }],
        ['useIncognitoPages', { launchContext: { useIncognitoPages: true } }],
    ] as const)('rejects ignoreTlsErrors combined with %s', (_name, browserOptions) => {
        expect(() => new AdaptivePlaywrightCrawler({ ignoreTlsErrors: true, browserOptions })).toThrow(
            '`ignoreTlsErrors` cannot be combined',
        );
    });

    test.each([
        [false, 1],
        [true, 0],
    ])('forwards ignoreIframes: %s to the inner PlaywrightCrawler', async (ignoreIframes, expectedMatches) => {
        const matches: number[] = [];
        const crawler = await makeOneshotCrawler(
            {
                browserOptions: { ignoreIframes },
                renderingTypePredictor: makeRiggedRenderingTypePredictor({
                    renderingType: 'clientOnly',
                    detectionProbabilityRecommendation: 0,
                }),
                requestHandler: async ({ parseWithCheerio }) => {
                    matches.push((await parseWithCheerio())('#inner').length);
                },
            },
            [`http://${HOSTNAME}:${port}/iframe`],
        );
        await crawler.run();

        expect(matches).toEqual([expectedMatches]);
    });

    test('launchContext reaches the browser launched for the browser-rendering path', async () => {
        const renderingTypePredictor = makeRiggedRenderingTypePredictor({
            renderingType: 'clientOnly',
            detectionProbabilityRecommendation: 0,
        });

        const distinctiveUserAgent = 'CrawleeAdaptiveBrowserOptionsTest/1.0';

        const crawler = await makeOneshotCrawler(
            {
                requestHandler: async () => {},
                renderingTypePredictor,
                browserOptions: { launchContext: { userAgent: distinctiveUserAgent } },
            },
            [`http://${HOSTNAME}:${port}/dynamic`],
        );

        await crawler.run();

        expect(lastDynamicRequestUserAgent).toBe(distinctiveUserAgent);
    });

    describe('in-flight rendering type detections', () => {
        test('are counted while running and settled once the crawl ends', async () => {
            const renderingTypePredictor = makeRiggedRenderingTypePredictor({
                detectionProbabilityRecommendation: 1,
                renderingType: 'clientOnly',
            });

            // A detection re-runs the user handler over plain HTTP, so the handler can observe whether
            // it is itself running inside a detection.
            const observedCounts: number[] = [];

            const crawler = await makeOneshotCrawler(
                {
                    requestHandler: async () => {
                        observedCounts.push(crawler.inFlightRenderingTypeDetectionCount);
                    },
                    renderingTypePredictor,
                },
                [`http://${HOSTNAME}:${port}/static`],
            );

            await crawler.run();

            expect(observedCounts).toEqual([0, 1]);
            expect(crawler.inFlightRenderingTypeDetectionCount).toBe(0);
        });

        // A crawler whose plain-HTTP detection attempt parks until released, so that a detection can be
        // observed mid-flight.
        const makeCrawlerWithBlockedDetection = async () => {
            const renderingTypePredictor = makeRiggedRenderingTypePredictor({
                detectionProbabilityRecommendation: 1,
                renderingType: 'clientOnly',
            });

            let releaseDetection!: () => void;
            const detectionReleased = new Promise<void>((resolve) => {
                releaseDetection = resolve;
            });
            let announceDetection!: () => void;
            const detectionStarted = new Promise<void>((resolve) => {
                announceDetection = resolve;
            });

            let handlerCalls = 0;
            const crawler = await makeOneshotCrawler(
                {
                    requestHandler: async () => {
                        handlerCalls += 1;
                        // The second call is the plain-HTTP detection attempt.
                        if (handlerCalls === 2) {
                            announceDetection();
                            await detectionReleased;
                        }
                    },
                    renderingTypePredictor,
                },
                [`http://${HOSTNAME}:${port}/static`],
            );

            return { crawler, renderingTypePredictor, detectionStarted, releaseDetection };
        };

        test('hold up drainRenderingDetections until their result is stored', async () => {
            const { crawler, renderingTypePredictor, detectionStarted, releaseDetection } =
                await makeCrawlerWithBlockedDetection();

            const runPromise = crawler.run();
            await detectionStarted;

            expect(crawler.inFlightRenderingTypeDetectionCount).toBe(1);

            let drained = false;
            const drainPromise = crawler.drainRenderingDetections().then(() => {
                drained = true;
            });

            await sleep(100);
            expect(drained).toBe(false);
            expect(renderingTypePredictor.storeResult).not.toHaveBeenCalled();

            releaseDetection();
            await drainPromise;

            expect(drained).toBe(true);
            expect(crawler.inFlightRenderingTypeDetectionCount).toBe(0);
            expect(renderingTypePredictor.storeResult).toHaveBeenCalledOnce();

            await runPromise;
        });

        test('hold up teardown until their result is stored', async () => {
            const { crawler, renderingTypePredictor, detectionStarted, releaseDetection } =
                await makeCrawlerWithBlockedDetection();

            const runPromise = crawler.run();
            await detectionStarted;

            let tornDown = false;
            const teardownPromise = crawler.teardown().then(() => {
                tornDown = true;
            });

            await sleep(100);
            expect(tornDown).toBe(false);

            releaseDetection();
            await teardownPromise;

            expect(renderingTypePredictor.storeResult).toHaveBeenCalledOnce();

            await runPromise;
        });

        test('an asynchronous predict decides the rendering path', async () => {
            const crawler = await makeOneshotCrawler(
                {
                    requestHandler: async () => {},
                    renderingTypePredictor: {
                        predict: async () => {
                            await sleep(10);
                            return { detectionProbabilityRecommendation: 0, renderingType: 'static' as const };
                        },
                        storeResult: () => {},
                    },
                },
                [`http://${HOSTNAME}:${port}/static`],
            );

            await crawler.run();

            // An unawaited prediction would read `undefined` off the promise and fall through to the browser.
            expect(crawler.statistics.state.httpOnlyRequestHandlerRuns).toBe(1);
            expect(crawler.statistics.state.browserRequestHandlerRuns).toBe(0);
        });

        test('a pending asynchronous storeResult holds up the crawl', async () => {
            let resolveStore!: () => void;
            const storeFinished = new Promise<void>((resolve) => {
                resolveStore = resolve;
            });
            const storeResult = vi.fn(() => storeFinished);

            const crawler = await makeOneshotCrawler(
                {
                    requestHandler: async () => {},
                    renderingTypePredictor: {
                        predict: () => ({
                            detectionProbabilityRecommendation: 1,
                            renderingType: 'clientOnly' as const,
                        }),
                        storeResult,
                    },
                },
                [`http://${HOSTNAME}:${port}/static`],
            );

            let finished = false;
            const runPromise = crawler.run().then(() => {
                finished = true;
            });

            await vi.waitFor(() => expect(storeResult).toHaveBeenCalledOnce());
            await sleep(100);

            // The detection itself is long done - what the crawl is waiting on is the predictor's write.
            expect(finished).toBe(false);
            expect(crawler.inFlightRenderingTypeDetectionCount).toBe(1);

            resolveStore();
            await runPromise;

            expect(finished).toBe(true);
            expect(crawler.inFlightRenderingTypeDetectionCount).toBe(0);
        });

        test('a storeResult that never settles is abandoned after the internal timeout', async () => {
            const messages: string[] = [];

            serviceLocator.setConfiguration(new Configuration({ internalTimeoutMillis: 250 }));

            const crawler = await makeOneshotCrawler(
                {
                    requestHandler: async () => {},
                    renderingTypePredictor: {
                        predict: () => ({
                            detectionProbabilityRecommendation: 1,
                            renderingType: 'clientOnly' as const,
                        }),
                        storeResult: () => new Promise<void>(() => {}),
                    },
                    logger: new RecordingLogger(messages),
                },
                [`http://${HOSTNAME}:${port}/static`],
            );

            await crawler.run();

            // The bound comes from `internalTimeoutMillis`, not an option of its own.
            expect(messages).toContainEqual(
                expect.stringContaining('Timed out after 0.25 seconds waiting for 1 rendering type detection(s)'),
            );
        });

        test('a rejected asynchronous storeResult is reported and does not fail the request', async () => {
            const messages: string[] = [];

            const crawler = await makeOneshotCrawler(
                {
                    requestHandler: async () => {},
                    renderingTypePredictor: {
                        predict: () => ({
                            detectionProbabilityRecommendation: 1,
                            renderingType: 'clientOnly' as const,
                        }),
                        storeResult: async () => {
                            throw new Error('the write failed');
                        },
                    },
                    logger: new RecordingLogger(messages),
                },
                [`http://${HOSTNAME}:${port}/static`],
            );

            const stats = await crawler.run();

            expect(stats.requestsFailed).toBe(0);
            expect(messages).toContainEqual(
                expect.stringContaining('Failed to store the rendering type detection result'),
            );
        });

        // Under `keepAlive` the crawl is ended by an external `teardown()`, with the pool still dispatching.
        test('teardown stops requests that start during the drain from opening new detections', async () => {
            const firstUrl = `http://${HOSTNAME}:${port}/static?q=first`;
            const secondUrl = `http://${HOSTNAME}:${port}/static?q=second`;

            let releaseDetection!: () => void;
            const detectionReleased = new Promise<void>((resolve) => {
                releaseDetection = resolve;
            });
            let announceDetection!: () => void;
            const detectionStarted = new Promise<void>((resolve) => {
                announceDetection = resolve;
            });

            // Keeps the drain pending for as long as the test needs, so the pool is guaranteed to reach the
            // second request while `teardown()` is still inside it.
            let releaseStore!: () => void;
            const storeFinished = new Promise<void>((resolve) => {
                releaseStore = resolve;
            });
            const storeResult = vi.fn(() => storeFinished);

            const handled: string[] = [];
            const crawler = new AdaptivePlaywrightCrawler({
                keepAlive: true,
                maxConcurrency: 1,
                maxRequestRetries: 0,
                requestList: await RequestList.open({ sources: [firstUrl, secondUrl] }),
                renderingTypePredictor: {
                    predict: () => ({ detectionProbabilityRecommendation: 1, renderingType: 'clientOnly' }),
                    storeResult,
                },
                requestHandler: async ({ request }) => {
                    handled.push(request.url);

                    // The second run of the first request is its detection attempt.
                    if (request.url === firstUrl && handled.filter((url) => url === firstUrl).length === 2) {
                        announceDetection();
                        await detectionReleased;
                    }
                },
            });

            const runPromise = crawler.run();
            await detectionStarted;

            const teardownPromise = crawler.teardown();
            releaseDetection();

            await vi.waitFor(() => expect(handled).toContain(secondUrl));
            expect(storeResult).toHaveBeenCalledOnce();

            releaseStore();
            await teardownPromise;
            await runPromise;

            expect(storeResult).toHaveBeenCalledOnce();
        });
    });
});
