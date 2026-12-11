import type {
    BrowserCrawlerOptions,
    BrowserCrawlingContext,
    BrowserHook,
    ContextPipeline,
    CrawlingContext,
    GetUserDataFromRequest,
    RouterHandler,
    RouterRoutes,
    RouteSchemas,
    RoutesFromSchemas,
} from '@crawlee/browser';
import { BrowserCrawler, RequestState, Router } from '@crawlee/browser';
import { serviceLocator } from '@crawlee/core';
import type { Dictionary } from '@crawlee/types';
import { assertBrowserPoolNotConfigured, parseArgument, schemas } from '@crawlee/utils/internal';
import type { HTTPResponse, Page } from 'puppeteer';
import { z } from 'zod';

import type { EnqueueLinksByClickingElementsOptions } from './enqueue-links/click-elements.js';
import { puppeteerBrowserPool } from './puppeteer-browser-pool.js';
import type { PuppeteerLaunchContext } from './puppeteer-launcher.js';
import type { InterceptHandler } from './utils/puppeteer-request-interception.js';
import type {
    BlockRequestsOptions,
    DirectNavigationOptions,
    InfiniteScrollOptions,
    InjectFileOptions,
    PuppeteerContextUtils,
    SaveSnapshotOptions,
} from './utils/puppeteer-utils.js';
import * as puppeteerUtils from './utils/puppeteer-utils.js';

export type PuppeteerGoToOptions = NonNullable<Parameters<Page['goto']>[1]>;

export interface PuppeteerCrawlingContext<
    UserData extends Dictionary = any, // with default to Dictionary we cant use a typed router in untyped crawler
>
    extends BrowserCrawlingContext<Page, HTTPResponse, UserData, PuppeteerGoToOptions>, PuppeteerContextUtils {}
export type PuppeteerHook<
    UserData extends Dictionary = any, // with default to Dictionary we cant use a typed router in untyped crawler
> = BrowserHook<PuppeteerCrawlingContext<UserData>>;

export interface PuppeteerCrawlerOptions<
    ContextExtension = Dictionary<never>,
    ExtendedContext extends PuppeteerCrawlingContext = PuppeteerCrawlingContext & ContextExtension,
    Routes extends Record<keyof Routes, Dictionary> = Record<
        string,
        GetUserDataFromRequest<PuppeteerCrawlingContext['request']>
    >,
    StatisticStateExtension extends object = {},
> extends BrowserCrawlerOptions<
    Page,
    HTTPResponse,
    PuppeteerCrawlingContext,
    ContextExtension,
    ExtendedContext,
    Routes,
    StatisticStateExtension
> {
    /**
     * Options used by {@apilink launchPuppeteer} to start new Puppeteer instances.
     */
    launchContext?: PuppeteerLaunchContext;

    /**
     * Whether to run browser in headless mode. Defaults to `true`.
     * Can be also set via {@apilink Configuration}.
     */
    headless?: boolean | 'new' | 'old';

    /**
     * Async functions that are sequentially evaluated after the page is created and before the navigation,
     * which means the page is typically still at `about:blank`. Anything set with `page.evaluate()` is therefore
     * lost on navigation; use `page.evaluateOnNewDocument()` to run code in the navigated document. Good for
     * setting additional cookies or browser properties before navigation. The function receives the
     * `crawlingContext`; the options object forwarded to `page.goto()` is available as
     * `crawlingContext.gotoOptions` and can be mutated in place.
     * A hook may optionally return a partial object whose properties are merged into the crawling context
     * (e.g. to override context members for subsequent hooks and pipeline stages).
     * Example:
     * ```
     * preNavigationHooks: [
     *     async ({ page, gotoOptions }) => {
     *         await page.evaluateOnNewDocument((attr) => { window.foo = attr; }, 'bar');
     *         gotoOptions.timeout = 60_000;
     *     },
     * ]
     * ```
     */
    preNavigationHooks?: BrowserHook<
        PuppeteerCrawlingContext<GetUserDataFromRequest<ExtendedContext['request']>>,
        ContextExtension
    >[];

    /**
     * Async functions that are sequentially evaluated after the navigation and before the `requestHandler`.
     * Good for checking if the navigation was successful. The function accepts `crawlingContext` as the only parameter.
     * A hook may optionally return a partial object whose properties are merged into the crawling context
     * (e.g. to override `response` after solving a challenge).
     * Example:
     * ```
     * postNavigationHooks: [
     *     async (crawlingContext) => {
     *         const { page } = crawlingContext;
     *         if (hasCaptcha(page)) {
     *             await solveCaptcha (page);
     *         }
     *     },
     * ]
     * ```
     */
    postNavigationHooks?: BrowserHook<
        PuppeteerCrawlingContext<GetUserDataFromRequest<ExtendedContext['request']>>,
        ContextExtension
    >[];
}

/**
 * Provides a simple framework for parallel crawling of web pages
 * using headless Chrome with [Puppeteer](https://github.com/puppeteer/puppeteer).
 * The URLs to crawl are fed either from a static list of URLs
 * or from a dynamic queue of URLs enabling recursive crawling of websites.
 *
 * Since `PuppeteerCrawler` uses headless Chrome to download web pages and extract data,
 * it is useful for crawling of websites that require to execute JavaScript.
 * If the target website doesn't need JavaScript, consider using {@apilink CheerioCrawler},
 * which downloads the pages using raw HTTP requests and is about 10x faster.
 *
 * The source URLs are represented using {@apilink Request} objects that are fed from the
 * {@apilink IRequestManager|request manager} provided via the {@apilink PuppeteerCrawlerOptions.requestManager|`requestManager`}
 * constructor option (a {@apilink RequestQueue} is itself a request manager). To read from a read-only source such
 * as a {@apilink RequestList} while still being able to enqueue new requests, combine it with a queue into a
 * {@apilink RequestManagerTandem} via {@apilink IRequestLoader.toTandem|`requestLoader.toTandem()`} and pass the
 * result as `requestManager`.
 *
 * > The {@apilink PuppeteerCrawlerOptions.requestList|`requestList`} and {@apilink PuppeteerCrawlerOptions.requestQueue|`requestQueue`}
 * > options are deprecated; they are still accepted and folded into a single `requestManager` for back-compat.
 *
 * The crawler finishes when there are no more {@apilink Request} objects to crawl.
 *
 * `PuppeteerCrawler` opens a new Chrome page (i.e. tab) for each {@apilink Request} object to crawl
 * and then calls the function provided by user as the {@apilink PuppeteerCrawlerOptions.requestHandler} option.
 *
 * New pages are only opened when there is enough free CPU and memory available, as judged by the crawler's
 * {@apilink ConcurrencySystem}.
 * Concurrency is tuned via the `minConcurrency`, `maxConcurrency` and `maxRequestsPerMinute` options of the
 * `PuppeteerCrawler` constructor, or, for finer control, by injecting a pre-configured
 * {@apilink ConcurrencySystem|`concurrencySystem`}.
 *
 * Note that the pool of Puppeteer instances is internally managed by the [BrowserPool](https://github.com/apify/browser-pool) class.
 *
 * **Example usage:**
 *
 * ```javascript
 * const crawler = new PuppeteerCrawler({
 *     async requestHandler({ page, request }) {
 *         // This function is called to extract data from a single web page
 *         // 'page' is an instance of Puppeteer.Page with page.goto(request.url) already called
 *         // 'request' is an instance of Request class with information about the page to load
 *         await Dataset.pushData({
 *             title: await page.title(),
 *             url: request.url,
 *             succeeded: true,
 *         })
 *     },
 *     async failedRequestHandler({ request }) {
 *         // This function is called when the crawling of a request failed too many times
 *         await Dataset.pushData({
 *             url: request.url,
 *             succeeded: false,
 *             errors: request.errorMessages,
 *         })
 *     },
 * });
 *
 * await crawler.run([
 *     'http://www.example.com/page-1',
 *     'http://www.example.com/page-2',
 * ]);
 * ```
 * @category Crawlers
 */
export class PuppeteerCrawler<
    ContextExtension = Dictionary<never>,
    ExtendedContext extends PuppeteerCrawlingContext = PuppeteerCrawlingContext & ContextExtension,
    Routes extends Record<keyof Routes, Dictionary> = Record<
        string,
        GetUserDataFromRequest<PuppeteerCrawlingContext['request']>
    >,
    StatisticStateExtension extends object = {},
> extends BrowserCrawler<
    Page,
    HTTPResponse,
    PuppeteerCrawlingContext,
    ContextExtension,
    ExtendedContext,
    Routes,
    StatisticStateExtension
> {
    /**
     * @internal
     */
    protected static override optionsShape = {
        ...BrowserCrawler.optionsShape,
        launchContext: schemas.anyObject.default(() => ({})),
        // Deliberately looser than the declared type: Puppeteer's own accepted string values have moved over
        // time (`'new'`/`'old'`, now `'shell'`), and the value is forwarded to it verbatim.
        headless: z.union([z.boolean(), z.string()]).optional(),
    };

    /** @internal */
    protected static override optionsSchema = z.strictObject(PuppeteerCrawler.optionsShape);

    /**
     * All `PuppeteerCrawler` parameters are passed via an options object.
     */
    constructor(
        options: PuppeteerCrawlerOptions<ContextExtension, ExtendedContext, Routes, StatisticStateExtension> = {},
    ) {
        const parsedOptions = parseArgument(options, PuppeteerCrawler.optionsSchema, 'PuppeteerCrawlerOptions');

        const { launchContext, headless, configuration, proxyConfiguration, ...browserCrawlerOptions } = parsedOptions;

        if (launchContext.proxyUrl) {
            throw new Error(
                'PuppeteerCrawlerOptions.launchContext.proxyUrl is not allowed in PuppeteerCrawler.' +
                    'Use PuppeteerCrawlerOptions.proxyConfiguration',
            );
        }

        if (options.browserPool) {
            // The raw options, not the parsed ones: `launchContext` has a default, so by now it is always set.
            assertBrowserPoolNotConfigured(new.target.name, {
                launchContext: options.launchContext,
                headless: options.headless,
            });
        }

        super({
            ...(browserCrawlerOptions as BrowserCrawlerOptions<
                Page,
                HTTPResponse,
                PuppeteerCrawlingContext,
                ContextExtension,
                ExtendedContext,
                Routes,
                StatisticStateExtension
            >),
            configuration,
            proxyConfiguration,
            browserPoolBuilder: (remoteBrowser) =>
                puppeteerBrowserPool({ launchContext, headless, configuration, remoteBrowser }),
            contextPipelineBuilder: () => this.#buildContextPipeline(),
        });
    }

    #buildContextPipeline(): ContextPipeline<CrawlingContext, PuppeteerCrawlingContext> {
        return this.buildContextPipeline().compose(this.#enhanceContext.bind(this));
    }

    async #enhanceContext(context: BrowserCrawlingContext<Page, HTTPResponse>) {
        const waitForSelector = async (selector: string, timeoutMs = 5_000) => {
            await context.page.waitForSelector(selector, { timeout: timeoutMs });
        };
        const parseWithCheerio = async (selector?: string, timeoutMs = 5_000) => {
            if (selector) {
                await waitForSelector(selector, timeoutMs);
            }

            return puppeteerUtils.parseWithCheerio(context.page, this.ignoreShadowRoots, this.ignoreIframes);
        };
        const querySelectorAll = async (selector: string, timeoutMs?: number) => {
            const matches = (await parseWithCheerio(selector, timeoutMs))(selector);

            // The browser located it but the Cheerio snapshot does not have it - a Puppeteer-only selector,
            // or an element under a shadow root/iframe the snapshot was told to ignore.
            if (matches.length === 0) {
                throw new Error(`Selector '${selector}' not found in the page snapshot.`);
            }

            return matches;
        };

        return {
            injectFile: async (filePath: string, options?: InjectFileOptions) =>
                puppeteerUtils.injectFile(context.page, filePath, options),
            injectJQuery: async () => {
                if (context.request.state === RequestState.BEFORE_NAV) {
                    context.log.warning(
                        'Using injectJQuery() in preNavigationHooks leads to unstable results. Use it in a postNavigationHook or a requestHandler instead.',
                    );
                    await puppeteerUtils.injectJQuery(context.page);
                    return;
                }
                await puppeteerUtils.injectJQuery(context.page, { surviveNavigations: false });
            },
            waitForSelector,
            parseWithCheerio,
            querySelectorAll,
            querySelectorOne: async (selector: string, timeoutMs?: number) =>
                (await querySelectorAll(selector, timeoutMs)).first(),
            enqueueLinksByClickingElements: async (
                options: Omit<EnqueueLinksByClickingElementsOptions, 'page' | 'requestManager'>,
            ) =>
                puppeteerUtils.enqueueLinksByClickingElements({
                    page: context.page,
                    requestManager: this.requestManager!,
                    ...options,
                }),
            blockRequests: async (options?: BlockRequestsOptions) =>
                puppeteerUtils.blockRequests(context.page, options),
            compileScript: (scriptString: string, ctx?: Dictionary) => puppeteerUtils.compileScript(scriptString, ctx),
            addInterceptRequestHandler: async (handler: InterceptHandler) =>
                puppeteerUtils.addInterceptRequestHandler(context.page, handler),
            removeInterceptRequestHandler: async (handler: InterceptHandler) =>
                puppeteerUtils.removeInterceptRequestHandler(context.page, handler),
            infiniteScroll: async (options?: InfiniteScrollOptions) =>
                puppeteerUtils.infiniteScroll(context.page, options),
            saveSnapshot: async (options?: SaveSnapshotOptions) =>
                puppeteerUtils.saveSnapshot(context.page, {
                    ...options,
                    configuration: serviceLocator.getConfiguration(),
                }),
        };
    }

    protected override async navigationHandler(
        crawlingContext: PuppeteerCrawlingContext,
        gotoOptions: DirectNavigationOptions,
    ) {
        return puppeteerUtils.gotoExtended(crawlingContext.page, crawlingContext.request, gotoOptions);
    }
}

/**
 * Creates new {@apilink Router} instance that works based on request labels.
 * This instance can then serve as a `requestHandler` of your {@apilink PuppeteerCrawler}.
 * Defaults to the {@apilink PuppeteerCrawlingContext}.
 *
 * > Serves as a shortcut for using `Router.create<PuppeteerCrawlingContext>()`.
 *
 * ```ts
 * import { PuppeteerCrawler, createPuppeteerRouter } from 'crawlee';
 *
 * const router = createPuppeteerRouter();
 * router.addHandler('label-a', async (ctx) => {
 *    ctx.log.info('...');
 * });
 * router.addDefaultHandler(async (ctx) => {
 *    ctx.log.info('...');
 * });
 *
 * const crawler = new PuppeteerCrawler({
 *     requestHandler: router,
 * });
 * await crawler.run();
 * ```
 */
export function createPuppeteerRouter<
    Context extends PuppeteerCrawlingContext = PuppeteerCrawlingContext,
    Routes extends Record<keyof Routes, Dictionary> = Record<string, GetUserDataFromRequest<Context['request']>>,
>(routes?: RouterRoutes<Context, Routes>): RouterHandler<Context, Routes>;
export function createPuppeteerRouter<
    Context extends PuppeteerCrawlingContext = PuppeteerCrawlingContext,
    UserData extends Dictionary = GetUserDataFromRequest<Context['request']>,
>(routes?: RouterRoutes<Context, Record<string, UserData>>): RouterHandler<Context, Record<string, UserData>>;
export function createPuppeteerRouter<
    Context extends PuppeteerCrawlingContext = PuppeteerCrawlingContext,
    const Schemas extends RouteSchemas = RouteSchemas,
>(schemas: Schemas): RouterHandler<Context, RoutesFromSchemas<Schemas>>;
export function createPuppeteerRouter(routesOrSchemas?: any): any {
    return Router.create(routesOrSchemas);
}
