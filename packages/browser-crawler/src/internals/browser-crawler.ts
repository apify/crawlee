import type {
    AddRequestsBatchedResult,
    BasicCrawlerOptions,
    CleanupRegistrar,
    ContextMiddleware,
    CrawlingContext,
    EnqueueLinksOptions,
    ErrorHandler,
    ExtractLinksOptions,
    GetUserDataFromRequest,
    LoadedRequest,
    CrawlingRequest,
    RequestHandler,
    RouterHandler,
} from '@crawlee/basic';
import {
    BasicCrawler,
    browserPoolCookieToToughCookie,
    ContextPipeline,
    cookieStringToToughCookie,
    EnqueueStrategy,
    NavigationSkippedError,
    skippedNavigationRequest,
    OwnedOrInjected,
    remainingNavigationWindowMillis,
    RequestState,
    ContextPipelineInitializationError,
    RequestHandlerError,
    RequestThrottledError,
    resolveBaseUrlForEnqueueLinksFiltering,
    SessionError,
    SessionRetiredError,
    toughCookieToBrowserPoolCookie,
    validators,
} from '@crawlee/basic';
import type { CommonPage } from '@crawlee/browser-pool';
import type { Awaitable, Cookie as CookieObject, Dictionary, IBrowserPool } from '@crawlee/types';
import {
    assertBrowserPoolNotConfigured,
    AWS_WAF_RETRY_CSS_SELECTORS,
    CLOUDFLARE_RETRY_CSS_SELECTORS,
    parseArgument,
    RETRY_CSS_SELECTORS,
    schemas,
    tryAbsoluteURL,
} from '@crawlee/utils/internal';
import { sleep } from '@crawlee/utils';
import { z } from 'zod';

import { addTimeoutToPromise, TimeoutError, tryCancel } from '@apify/timeout';

import type { CrawlerRemoteBrowserOptions } from './browser-launcher.js';

interface BaseResponse {
    status(): number;
    /** Optional because only Playwright and Puppeteer responses are guaranteed to carry it. */
    headers?(): Record<string, string>;
}

/**
 * The type of a browser pool the crawler builds (and therefore owns) for itself. It's an {@apilink IBrowserPool} that
 * additionally exposes the lifecycle hooks a crawler only ever calls on a pool it created — which is why
 * {@apilink IBrowserPool} itself intentionally omits them: `releaseAllBrowsers()` at the end of every run, and
 * `destroy()` once the crawler itself is destroyed.
 */
export type OwnedBrowserPool<Page> = IBrowserPool<Page> & {
    releaseAllBrowsers: () => Promise<void>;
    destroy: () => Promise<void>;
};

type ContextDifference<T, U> = Omit<U, keyof T> & Partial<U>;

export interface BrowserCrawlingContext<
    Page extends CommonPage = CommonPage,
    Response extends BaseResponse = BaseResponse,
    UserData extends Dictionary = any, // with default to Dictionary we cant use a typed router in untyped crawler
    GoToOptions extends Dictionary = Dictionary,
> extends CrawlingContext<UserData> {
    /**
     * The browser page object where the web page is loaded and rendered.
     */
    page: Page;

    /**
     * The request object that was successfully loaded and navigated to, including the {@apilink Request.loadedUrl|`loadedUrl`} property.
     */
    request: LoadedRequest<CrawlingRequest<UserData>>;

    /**
     * The HTTP response object returned by the browser's navigation.
     */
    response: Response;

    /**
     * Options object passed to the underlying `page.goto()` call. `preNavigationHooks` can mutate this
     * object (or return `{ gotoOptions: ... }`) to influence the navigation.
     */
    gotoOptions: GoToOptions;

    /**
     * Extracts URLs from the current page, without adding them to the request queue.
     */
    extractLinks: (options?: ExtractLinksOptions) => Promise<string[]>;

    /**
     * Helper function for extracting URLs from the current page and adding them to the request queue.
     */
    enqueueLinks: (options?: EnqueueLinksOptions) => Promise<AddRequestsBatchedResult>;
}

export type BrowserHook<Context = BrowserCrawlingContext, ContextExtension = {}> = (
    crawlingContext: Context & ContextExtension,
) => Awaitable<void | Partial<Context>>;

const COOKIES_BEFORE_HOOKS = Symbol('cookiesBeforeHooks');

const readContextField = <T>(ctx: object, key: symbol): T => (ctx as Record<symbol, unknown>)[key] as T;

export interface BrowserCrawlerOptions<
    Page extends CommonPage = CommonPage,
    Response extends BaseResponse = BaseResponse,
    Context extends BrowserCrawlingContext<Page, Response> = BrowserCrawlingContext<Page, Response>,
    ContextExtension = Dictionary<never>,
    ExtendedContext extends Context = Context & ContextExtension,
    Routes extends Record<keyof Routes, Dictionary> = Record<string, GetUserDataFromRequest<Context['request']>>,
    StatisticStateExtension extends object = {},
> extends Omit<
    BasicCrawlerOptions<Context, ContextExtension, ExtendedContext, Routes, StatisticStateExtension>,
    // Overridden with browser context; `contextPipelineBuilder` is supplied by the concrete crawler
    'requestHandler' | 'failedRequestHandler' | 'errorHandler' | 'contextPipelineBuilder'
> {
    /**
     * The browser pool the crawler should serve its pages from. This is the single way to run a pool with
     * non-default options: build one with the factory that matches your crawler
     * ({@apilink playwrightBrowserPool}, {@apilink puppeteerBrowserPool}, {@apilink stagehandBrowserPool}) - it
     * accepts every {@apilink BrowserPoolOptions|`BrowserPool` option} and supplies the correct browser plugin
     * itself, so the pool can never mismatch the crawler.
     *
     * A pool passed in this way is borrowed, not owned: the crawler will not tear it down, which is what makes it
     * shareable across crawlers. Since the crawler then builds nothing itself, the options that configure its own
     * pool (`launchContext`, `headless`, `remoteBrowser`) are rejected rather than silently ignored.
     *
     * When omitted, the crawler builds - and tears down - a default pool for its own browser.
     */
    browserPool?: IBrowserPool<Page>;

    /**
     * Connect to a remote browser service (Browserbase, Browserless, Steel, …) instead of launching locally.
     *
     * The crawler builds its pool around a remote variant of its own browser plugin, so the connection is always
     * for the right browser. Supply the connection details only: a static `endpoint` URL, a function returning one
     * per launch, or a {@apilink RemoteBrowserProvider}.
     *
     * Cannot be combined with `browserPool`. To tune the pool, or to share it across crawlers, pass the same
     * `remoteBrowser` to the pool factory for your crawler ({@apilink playwrightBrowserPool},
     * {@apilink puppeteerBrowserPool}, {@apilink stagehandBrowserPool}) and pass the result as `browserPool`.
     */
    remoteBrowser?: CrawlerRemoteBrowserOptions;

    /**
     * Function that is called to process each request.
     *
     * The function receives the {@apilink BrowserCrawlingContext}
     * (actual context will be enhanced with the crawler specific properties) as an argument, where:
     * - {@apilink BrowserCrawlingContext.request|`request`} is an instance of the {@apilink Request} object
     * with details about the URL to open, HTTP method etc;
     * - {@apilink BrowserCrawlingContext.page|`page`} is an instance of the
     * Puppeteer [Page](https://pptr.dev/api/puppeteer.page) or
     * Playwright [Page](https://playwright.dev/docs/api/class-page);
     * - {@apilink BrowserCrawlingContext.response|`response`} is an instance of the
     * Puppeteer [Response](https://pptr.dev/api/puppeteer.httpresponse) or
     * Playwright [Response](https://playwright.dev/docs/api/class-response),
     * which is the main resource response as returned by the respective `page.goto()` function.
     *
     * The function must return a promise, which is then awaited by the crawler.
     *
     * If the function throws an exception, the crawler will try to re-crawl the
     * request later, up to the {@apilink BrowserCrawlerOptions.maxRequestRetries|`maxRequestRetries`} times.
     * If all the retries fail, the crawler calls the function
     * provided to the {@apilink BrowserCrawlerOptions.failedRequestHandler|`failedRequestHandler`} parameter.
     * To make this work, we should **always**
     * let our function throw exceptions rather than catch them.
     * The exceptions are logged to the request using the
     * {@apilink CrawlingRequest.pushErrorMessage|`request.pushErrorMessage()`} function.
     */
    requestHandler?: RouterHandler<ExtendedContext, Routes> | RequestHandler<ExtendedContext>;

    /**
     * User-provided function that allows modifying the request object before it gets retried by the crawler.
     * It's executed before each retry for the requests that failed less than {@apilink BrowserCrawlerOptions.maxRequestRetries|`maxRequestRetries`} times.
     *
     * The function receives the {@apilink BrowserCrawlingContext}
     * (actual context will be enhanced with the crawler specific properties) as the first argument,
     * where the {@apilink BrowserCrawlingContext.request|`request`} corresponds to the request to be retried.
     * Second argument is the `Error` instance that
     * represents the last error thrown during processing of the request.
     */
    errorHandler?: ErrorHandler<CrawlingContext, ExtendedContext>;

    /**
     * A function to handle requests that failed more than `option.maxRequestRetries` times.
     *
     * The function receives the {@apilink BrowserCrawlingContext}
     * (actual context will be enhanced with the crawler specific properties) as the first argument,
     * where the {@apilink BrowserCrawlingContext.request|`request`} corresponds to the failed request.
     * Second argument is the `Error` instance that
     * represents the last error thrown during processing of the request.
     */
    failedRequestHandler?: ErrorHandler<CrawlingContext, ExtendedContext>;

    /**
     * Async functions that are sequentially evaluated after the page is created and before the navigation.
     * The page is typically still at `about:blank`, so anything set with `page.evaluate()` is lost on navigation.
     * To run code in the navigated document, use `page.addInitScript()` (Playwright) or
     * `page.evaluateOnNewDocument()` (Puppeteer). Good for setting additional cookies or browser properties
     * before navigation. The function receives the `crawlingContext`; the options object forwarded to
     * `page.goto()` is available as `crawlingContext.gotoOptions` and can be mutated in place.
     *
     * **Example:**
     *
     * ```js
     * preNavigationHooks: [
     *     async ({ gotoOptions }) => {
     *         gotoOptions.timeout = 60_000;
     *         gotoOptions.waitUntil = 'domcontentloaded';
     *     },
     * ]
     * ```
     *
     * A hook may optionally return a partial object whose properties are merged into the crawling context,
     * allowing the hook to override context members for subsequent hooks and pipeline stages.
     *
     * The context is built up in the following order: base context (`request`, `session`, helpers, ...) ->
     * `extendContext` -> page creation -> `preNavigationHooks` -> navigation -> `postNavigationHooks` ->
     * `requestHandler`. This means the members added by `extendContext` and the created `page` are already
     * available here; `response` becomes available only after navigation. Page creation runs the browser pool's
     * {@apilink BrowserPoolHooks.prePageCreateHooks|`prePageCreateHooks`} and
     * {@apilink BrowserPoolHooks.postPageCreateHooks|`postPageCreateHooks`}, so those always run before these hooks.
     */
    preNavigationHooks?: BrowserHook<Context, ContextExtension>[];

    /**
     * Async functions that are sequentially evaluated after the navigation and before the `requestHandler`.
     * Good for checking if the navigation was successful. The function accepts `crawlingContext` as the only parameter.
     *
     * A hook may optionally return a partial object whose properties are merged into the crawling context.
     * This is useful for overriding context members (e.g. `response`) after solving a challenge.
     *
     * **Example:**
     *
     * ```js
     * postNavigationHooks: [
     *     async (crawlingContext) => {
     *         const { page } = crawlingContext;
     *         if (hasCaptcha(page)) {
     *             await solveCaptcha(page);
     *         }
     *     },
     *     async (crawlingContext) => {
     *         if (await needsRevalidation(crawlingContext)) {
     *             return { response: await crawlingContext.page.reload() };
     *         }
     *     },
     * ]
     * ```
     */
    postNavigationHooks?: BrowserHook<Context, ContextExtension>[];

    /**
     * Timeout for the whole navigation phase, in seconds. A single window shared by the `preNavigationHooks`,
     * the page navigation, and the `postNavigationHooks` - so a slow hook eats into the same budget the
     * navigation uses. Separate from the
     * {@apilink BasicCrawlerOptions.requestHandlerTimeoutSecs|`requestHandlerTimeoutSecs`}, which times only the
     * request handler.
     */
    navigationTimeoutSecs?: number;

    /**
     * Defines whether the cookies should be persisted for sessions. Enabled by default.
     */
    saveResponseCookies?: boolean;

    /**
     * Whether to ignore custom elements (and their #shadow-roots) when processing the page content via `parseWithCheerio` helper.
     * By default, they are expanded automatically. Use this option to disable this behavior.
     */
    ignoreShadowRoots?: boolean;

    /**
     * Whether to ignore `iframes` when processing the page content via `parseWithCheerio` helper.
     * By default, `iframes` are expanded automatically. Use this option to disable this behavior.
     */
    ignoreIframes?: boolean;
}

/**
 * Whether an error thrown by `page.goto()` is a navigation timeout - either our own {@apilink TimeoutError}
 * or the driver's, which Playwright/Puppeteer report with their own class and a `Timeout ... exceeded` message
 * naming the raw millisecond value rather than the configured window.
 */
function isNavigationTimeoutError(error: Error): boolean {
    return (
        error instanceof TimeoutError ||
        error?.name === 'TimeoutError' ||
        error?.constructor?.name === 'TimeoutError' ||
        /timeout.*exceeded/i.test(error?.message ?? '')
    );
}

/**
 * Provides a simple framework for parallel crawling of web pages
 * using headless browsers with [Puppeteer](https://github.com/puppeteer/puppeteer)
 * and [Playwright](https://github.com/microsoft/playwright).
 * The URLs to crawl are fed either from a static list of URLs
 * or from a dynamic queue of URLs enabling recursive crawling of websites.
 *
 * Since `BrowserCrawler` uses headless (or even headful) browsers to download web pages and extract data,
 * it is useful for crawling of websites that require to execute JavaScript.
 * If the target website doesn't need JavaScript, we should consider using the {@apilink CheerioCrawler},
 * which downloads the pages using raw HTTP requests and is about 10x faster.
 *
 * The source URLs are represented by the {@apilink Request} objects that are fed from the
 * {@apilink IRequestManager|request manager} provided via the {@apilink BrowserCrawlerOptions.requestManager|`requestManager`}
 * constructor option (a {@apilink RequestQueue} is itself a request manager). If no `requestManager` is provided,
 * the crawler will open the default request queue either when the {@apilink BrowserCrawler.addRequests|`crawler.addRequests()`} function is called,
 * or if `requests` parameter (representing the initial requests) of the {@apilink BrowserCrawler.run|`crawler.run()`} function is provided.
 *
 * To read from a read-only source such as a {@apilink RequestList} while still being able to enqueue new requests,
 * combine it with a queue into a {@apilink RequestManagerTandem} via {@apilink IRequestLoader.toTandem|`requestLoader.toTandem()`}
 * and pass the result as `requestManager`.
 *
 * > The {@apilink BrowserCrawlerOptions.requestList|`requestList`} and {@apilink BrowserCrawlerOptions.requestQueue|`requestQueue`}
 * > options are deprecated; they are still accepted and folded into a single `requestManager` for back-compat.
 *
 * The crawler finishes when there are no more {@apilink Request} objects to crawl.
 *
 * `BrowserCrawler` opens a new browser page (i.e. tab or window) for each {@apilink Request} object to crawl
 * and then calls the function provided by user as the {@apilink BrowserCrawlerOptions.requestHandler|`requestHandler`} option.
 *
 * New pages are only opened when there is enough free CPU and memory available, as judged by the crawler's
 * {@apilink ConcurrencySystem}.
 * Concurrency is tuned via the `minConcurrency`, `maxConcurrency` and `maxRequestsPerMinute` options of the
 * `BrowserCrawler` constructor, or, for finer control, by injecting a pre-configured
 * {@apilink ConcurrencySystem|`concurrencySystem`}.
 *
 * > *NOTE:* the pool of browser instances is internally managed by the {@apilink BrowserPool} class.
 *
 * @category Crawlers
 */
export abstract class BrowserCrawler<
    Page extends CommonPage = CommonPage,
    Response extends BaseResponse = BaseResponse,
    Context extends BrowserCrawlingContext<Page, Response> = BrowserCrawlingContext<Page, Response>,
    ContextExtension = Dictionary<never>,
    ExtendedContext extends Context = Context & ContextExtension,
    Routes extends Record<keyof Routes, Dictionary> = Record<string, GetUserDataFromRequest<Context['request']>>,
    StatisticStateExtension extends object = {},
    GoToOptions extends Dictionary = Dictionary,
> extends BasicCrawler<Context, ContextExtension, ExtendedContext, Routes, StatisticStateExtension> {
    /** Backs the {@apilink BrowserCrawler.browserPool|`browserPool`} getter. */
    #browserPoolDep: OwnedOrInjected<IBrowserPool<Page>, OwnedBrowserPool<Page>>;

    /**
     * A reference to the underlying browser pool that manages the crawler's browsers. Typed as
     * {@apilink IBrowserPool} so custom implementations can be plugged in via the `browserPool` constructor option.
     */
    get browserPool(): IBrowserPool<Page> {
        return this.#browserPoolDep.value;
    }

    protected readonly ignoreShadowRoots: boolean;
    protected readonly ignoreIframes: boolean;

    readonly #navigationTimeoutMillis: number;
    readonly #preNavigationHooks: BrowserHook<Context>[];
    readonly #postNavigationHooks: BrowserHook<Context>[];
    readonly #saveResponseCookies: boolean;

    /**
     * @internal
     */
    protected static override optionsShape = {
        ...BasicCrawler.optionsShape,

        navigationTimeoutSecs: schemas.anyNumber
            .refine((value) => value > 0, 'Expected a number greater than 0')
            .default(60),
        preNavigationHooks: schemas.anyArray.default(() => []),
        postNavigationHooks: schemas.anyArray.default(() => []),

        browserPool: validators.browserPool.optional(),
        browserPoolBuilder: schemas.anyFunction.optional(),
        remoteBrowser: schemas.anyObject.optional(),
        saveResponseCookies: z.boolean().default(true),
        proxyConfiguration: validators.proxyConfiguration.optional(),
        ignoreIframes: z.boolean().default(false),
        ignoreShadowRoots: z.boolean().default(false),
    };

    /** @internal */
    protected static optionsSchema = z.strictObject(BrowserCrawler.optionsShape);

    /**
     * All `BrowserCrawler` parameters are passed via an options object.
     * @internal
     */
    protected constructor(
        options: BrowserCrawlerOptions<
            Page,
            Response,
            Context,
            ContextExtension,
            ExtendedContext,
            Routes,
            StatisticStateExtension
        > & {
            contextPipelineBuilder: () => ContextPipeline<CrawlingContext, Context>;
            /**
             * Builds the pool the crawler owns, used only when the user injected no `browserPool`. Supplied by the
             * concrete crawler, which is the only place that knows which browser plugin to run - that is also why
             * `remoteBrowser` is handed to it rather than acted upon here.
             */
            browserPoolBuilder: (remoteBrowser?: CrawlerRemoteBrowserOptions) => OwnedBrowserPool<Page>;
        },
    ) {
        const {
            navigationTimeoutSecs,
            saveResponseCookies,
            browserPool,
            remoteBrowser,
            preNavigationHooks,
            postNavigationHooks,
            ignoreIframes,
            ignoreShadowRoots,
            contextPipelineBuilder,
            browserPoolBuilder,
            extendContext,
            ...basicCrawlerOptions
        } = parseArgument(options, BrowserCrawler.optionsSchema, 'BrowserCrawlerOptions');

        if (browserPool) {
            assertBrowserPoolNotConfigured(new.target.name, { remoteBrowser });
        }

        const skipGuard =
            <Ctx extends Context>(
                action: (ctx: Ctx) => Awaitable<void | Partial<Ctx>>,
            ): ContextMiddleware<Ctx, Partial<Ctx>> =>
            async (ctx) =>
                ctx.request.skipNavigation ? {} : ((await action(ctx)) ?? {});

        super({
            ...basicCrawlerOptions,
            contextPipelineBuilder: () => {
                // A single navigation window covers the pre-navigation hooks, the navigation, and the
                // post-navigation hooks: the whole phase shares one `navigationTimeoutSecs` budget, so a slow
                // hook eats into the same window the navigation uses. The navigation itself is bounded by
                // capping its `gotoOptions.timeout` to the remaining budget.
                const windowGuard = <Ctx extends Context>(
                    step: (ctx: Ctx) => Awaitable<void | Partial<Ctx>>,
                ): ContextMiddleware<Ctx, Partial<Ctx>> =>
                    skipGuard(async (ctx: Ctx) => {
                        const remaining = remainingNavigationWindowMillis(ctx, this.#navigationTimeoutMillis);
                        if (remaining <= 0) {
                            throw new TimeoutError(
                                `Navigation timed out after ${this.#navigationTimeoutMillis / 1000} seconds.`,
                            );
                        }
                        return addTimeoutToPromise(
                            async () => step(ctx),
                            remaining,
                            `Navigation timed out after ${this.#navigationTimeoutMillis / 1000} seconds.`,
                        );
                    });

                let pipeline = contextPipelineBuilder().compose(this.#prepareNavigation.bind(this));

                for (const hook of this.#preNavigationHooks) {
                    pipeline = pipeline.compose(windowGuard(hook));
                }

                pipeline = pipeline.compose(skipGuard(this.navigate.bind(this)));

                for (const hook of this.#postNavigationHooks) {
                    pipeline = pipeline.compose(windowGuard(hook));
                }

                return pipeline
                    .compose(skipGuard(this.#finalizeNavigation.bind(this)))
                    .compose(this.#handleBlockedRequestByContent.bind(this))
                    .compose(this.#restoreRequestState.bind(this));
            },
            extendContext,
        });

        this.#navigationTimeoutMillis = navigationTimeoutSecs * 1000;
        // The public option hooks are extension-aware; internal storage uses the base context type
        // (the pipeline composes hooks against the concrete context, which does not statically carry
        // `ContextExtension`). The extension members are present at runtime regardless.
        this.#preNavigationHooks = preNavigationHooks as BrowserHook<Context>[];
        this.#postNavigationHooks = postNavigationHooks as BrowserHook<Context>[];
        this.ignoreIframes = ignoreIframes;
        this.ignoreShadowRoots = ignoreShadowRoots;

        this.#saveResponseCookies = saveResponseCookies;

        this.#browserPoolDep = OwnedOrInjected.resolve(browserPool, () => browserPoolBuilder(remoteBrowser));
    }

    /** @internal */
    protected override getNavigationTimeoutMillis(): number {
        return this.#navigationTimeoutMillis;
    }

    protected buildContextPipeline(): ContextPipeline<
        CrawlingContext,
        BrowserCrawlingContext<Page, Response, Dictionary>
    > {
        return ContextPipeline.create<CrawlingContext>().compose(this.#preparePage.bind(this));
    }

    async #containsSelectors(page: CommonPage, selectors: string[]): Promise<string[] | null> {
        const query = async () => Promise.all(selectors.map((selector) => (page as any).$(selector)));

        // a challenge page navigates itself once it is solved, which destroys the context of an in-flight query
        const elements = await query().catch(async () => {
            await sleep(1000);
            return query();
        });

        const foundSelectors = elements
            .map((x, i) => [x, selectors[i]] as [any, string])
            .filter(([x]) => x !== null)
            .map(([, selector]) => selector);

        return foundSelectors.length > 0 ? foundSelectors : null;
    }

    /** The getter from `preparePage` throws when navigation produced no response and no hook overrode it. */
    #navigationResponse(crawlingContext: BrowserCrawlingContext<Page, Response>): Response | undefined {
        try {
            return crawlingContext.response;
        } catch {
            return undefined;
        }
    }

    async #detectSelfResolvingChallenge(
        crawlingContext: BrowserCrawlingContext<Page, Response>,
    ): Promise<string | null> {
        const { page } = crawlingContext;
        const statusCode = this.#navigationResponse(crawlingContext)?.status();

        if (statusCode === 403 && (await this.#containsSelectors(page, CLOUDFLARE_RETRY_CSS_SELECTORS))) {
            return 'Cloudflare';
        }

        if (statusCode === 202 && (await this.#containsSelectors(page, AWS_WAF_RETRY_CSS_SELECTORS))) {
            return 'AWS WAF';
        }

        return null;
    }

    async #isRequestBlocked(crawlingContext: BrowserCrawlingContext<Page, Response>): Promise<string | false> {
        const { page } = crawlingContext;
        const response = this.#navigationResponse(crawlingContext);

        const foundSelectors = await this.#containsSelectors(page, RETRY_CSS_SELECTORS);
        const statusCode = response?.status() ?? 0;

        if (foundSelectors) return `Found selectors: ${foundSelectors.join(', ')}`;
        if (this.blockedStatusCodes.has(statusCode)) return `Received blocked status code: ${statusCode}`;

        return false;
    }

    async #preparePage(
        crawlingContext: CrawlingContext,
        onCleanup: CleanupRegistrar,
    ): Promise<ContextDifference<CrawlingContext, BrowserCrawlingContext<Page, Response, Dictionary>>> {
        const page = await this.browserPool.newPage({
            id: crawlingContext.id,
            session: crawlingContext.session,
        });
        tryCancel();

        onCleanup((failure) => {
            crawlingContext.registerDeferredCleanup(async () => {
                const cause =
                    failure instanceof RequestHandlerError || failure instanceof ContextPipelineInitializationError
                        ? failure.cause
                        : failure;

                // Only tells the pool what to do with the page's browser state - the request's failure, if any, has
                // already been handled. A thrown `SessionError` or a blocked session counts as a block; a session
                // unusable for any other reason is reported as retired. `retire()`/`markBad()` also bump the usage
                // count, so the block check must come first.
                const { session } = crawlingContext;
                const closeReason =
                    cause instanceof SessionError
                        ? cause
                        : session.isBlocked()
                          ? new SessionError()
                          : session.isUsable()
                            ? undefined
                            : new SessionRetiredError();

                await this.browserPool
                    .closePage(page, { error: closeReason })
                    .catch((closeError: Error) => this.log.debug('Error while closing page', { error: closeError }));
            });
        });

        const addRequests = crawlingContext.addRequests;

        const extractLinks = async (options?: ExtractLinksOptions): Promise<string[]> => {
            return extractUrlsFromPage(
                page as any,
                options?.selector ?? 'a',
                options?.baseUrl ?? crawlingContext.request.loadedUrl ?? crawlingContext.request.url,
            );
        };

        return {
            page,
            get response(): Response {
                throw new Error(
                    "The `response` property is not available. This might mean that you're trying to access it before navigation or that navigation resulted in `null` (e.g. `about:` URLs, or in Firefox a page that runs `location.replace()` while loading)",
                );
            },
            get gotoOptions(): Dictionary {
                throw new Error('The `gotoOptions` property is not available until `prepareNavigation` runs.');
            },
            extractLinks,
            enqueueLinks: async (options: EnqueueLinksOptions = {}) => {
                const baseUrl = resolveBaseUrlForEnqueueLinksFiltering({
                    enqueueStrategy: options.strategy,
                    finalRequestUrl: crawlingContext.request.loadedUrl,
                    originalRequestUrl: crawlingContext.request.url,
                    userProvidedBaseUrl: options.baseUrl,
                });

                const urls = await extractLinks(options);

                return addRequests(urls, {
                    ...options,
                    baseUrl,
                    strategy: options.strategy ?? EnqueueStrategy.SameHostname,
                });
            },
        };
    }

    async #prepareNavigation(crawlingContext: Context): Promise<Partial<Context>> {
        if (crawlingContext.request.skipNavigation) {
            return {
                request: skippedNavigationRequest(crawlingContext.request) as LoadedRequest<CrawlingRequest>,
                get response(): Response {
                    throw new NavigationSkippedError(
                        'The `response` property is not available - `skipNavigation` was used',
                    );
                },
            } as Partial<Context>;
        }

        crawlingContext.request.state = RequestState.BEFORE_NAV;

        return {
            // Default to the full navigation timeout so a pre-navigation hook can read it; `navigate` narrows it
            // to the remaining shared window unless a hook overrode it (see there).
            gotoOptions: { timeout: this.#navigationTimeoutMillis } as unknown as GoToOptions,
            [COOKIES_BEFORE_HOOKS]: this.getCookieHeaderFromRequest(crawlingContext.request),
        } as unknown as Partial<Context>;
    }

    // oxlint-disable-next-line crawlee/prefer-private-fields -- patched by @crawlee/otel
    private async navigate(crawlingContext: Context): Promise<Partial<Context>> {
        tryCancel();

        const gotoOptions = crawlingContext.gotoOptions as GoToOptions;
        const remaining = remainingNavigationWindowMillis(crawlingContext, this.#navigationTimeoutMillis);
        if (remaining <= 0) {
            throw new TimeoutError(`Navigation timed out after ${this.#navigationTimeoutMillis / 1000} seconds.`);
        }
        // If a hook left the default `navigationTimeoutMillis` in place, bound the goto to whatever is left of the
        // shared navigation window. If it overrode the value - including `0`, Playwright's "no timeout" - honour
        // that verbatim as the goto's own timeout. The driver enforces this natively (so a timed-out goto is
        // aborted, not left lingering) and `handleNavigationTimeout` turns its error into our own message.
        const gotoTimeout = gotoOptions as { timeout?: number };
        if (gotoTimeout.timeout === this.#navigationTimeoutMillis) {
            gotoTimeout.timeout = remaining;
        }
        const cookiesBeforeHooks = readContextField<string>(crawlingContext, COOKIES_BEFORE_HOOKS);
        const cookiesAfterHooks = this.getCookieHeaderFromRequest(crawlingContext.request);

        await this.#applyCookies(crawlingContext, cookiesBeforeHooks, cookiesAfterHooks);

        let response: Response | undefined;
        try {
            response = (await this.navigationHandler(crawlingContext, gotoOptions)) ?? undefined;
        } catch (error) {
            await this.#handleNavigationTimeout(crawlingContext, error as Error);
            crawlingContext.request.state = RequestState.ERROR;
            this.#throwIfProxyError(error as Error);
            throw error;
        }
        tryCancel();

        crawlingContext.request.state = RequestState.AFTER_NAV;

        // Without a response, the throwing getter from `preparePage` stays.
        return (response ? { response } : {}) as Partial<Context>;
    }

    async #finalizeNavigation(crawlingContext: Context): Promise<Partial<Context>> {
        tryCancel();

        const response = this.#navigationResponse(crawlingContext);

        await this.#processResponse(response, crawlingContext);
        tryCancel();

        // Persist cookies from the navigation response before the user handler runs.
        // Cookies set during `requestHandler` are saved again afterwards.
        await this.#persistCookiesFromPage(crawlingContext);

        return { request: crawlingContext.request as LoadedRequest<CrawlingRequest> } as Partial<Context>;
    }

    /**
     * Copies cookies from the live browser page into the session cookie jar.
     */
    async #persistCookiesFromPage(
        crawlingContext: Pick<BrowserCrawlingContext<Page, Response>, 'session' | 'page' | 'request'>,
    ): Promise<void> {
        if (!this.#saveResponseCookies || !crawlingContext.session) {
            return;
        }

        const { cookies } = await this.browserPool.extractPageState(crawlingContext.page);
        tryCancel();
        // Prefer the live page URL — the handler may have navigated after the initial load.
        const url =
            (await crawlingContext.page.url()) || crawlingContext.request.loadedUrl || crawlingContext.request.url;
        for (const cookie of cookies) {
            try {
                await crawlingContext.session.cookieJar.setCookie(browserPoolCookieToToughCookie(cookie), url, {
                    ignoreError: false,
                });
            } catch (e) {
                this.log.debug(`Could not set cookie: ${(e as Error).message}`);
            }
        }
    }

    /**
     * Runs the user request handler, then re-reads browser cookies so login flows /
     * `page.setCookie` / XHR `Set-Cookie` updates are stored for later requests.
     * @internal
     */
    protected override async runRequestHandler(crawlingContext: ExtendedContext): Promise<void> {
        try {
            await super.runRequestHandler(crawlingContext);
        } finally {
            if (!crawlingContext.request.skipNavigation) {
                try {
                    await this.#persistCookiesFromPage(crawlingContext);
                } catch {
                    // Page may already be closed on some failure paths; ignore.
                }
            }
        }
    }

    async #handleBlockedRequestByContent(
        crawlingContext: BrowserCrawlingContext<Page, Response>,
    ): Promise<{ response?: Response }> {
        if (!this.retryOnBlocked) return {};

        const page = crawlingContext.page as any;

        // A passed challenge navigates to the actual page, whose response replaces the one of the challenge.
        let navigationResponse: Response | undefined;
        const onResponse = (response: any) => {
            if (response.request().isNavigationRequest() && response.frame() === page.mainFrame()) {
                navigationResponse = response;
            }
        };

        page.on('response', onResponse);

        try {
            // Cloudflare and AWS WAF serve challenges a browser can pass on its own, with a 403 and a 202 status respectively.
            // Wait 5 seconds for the JS challenge to load / resolve before judging the page.
            const challenge = await this.#detectSelfResolvingChallenge(crawlingContext);

            if (challenge) {
                await sleep(5000);

                const foundSelectors = await this.#containsSelectors(page, RETRY_CSS_SELECTORS);

                if (foundSelectors) {
                    throw new SessionError(
                        `${challenge} challenge failed, found selectors: ${foundSelectors.join(', ')}`,
                    );
                }

                return navigationResponse ? { response: navigationResponse } : {};
            }
        } finally {
            page.off('response', onResponse);
        }

        const error = await this.#isRequestBlocked(crawlingContext);
        if (error) throw new SessionError(error);

        return {};
    }

    async #restoreRequestState(crawlingContext: CrawlingContext) {
        crawlingContext.request.state = RequestState.REQUEST_HANDLER;
        return {};
    }

    async #applyCookies(
        { session, request, page }: BrowserCrawlingContext<Page, Response>,
        preHooksCookies: string,
        postHooksCookies: string,
    ) {
        const sessionCookie = session
            ? (await session.cookieJar.getCookies(request.url)).map(toughCookieToBrowserPoolCookie)
            : [];
        const parsedPreHooksCookies = preHooksCookies.split(/ *; */).map((c) => cookieStringToToughCookie(c));
        const parsedPostHooksCookies = postHooksCookies.split(/ *; */).map((c) => cookieStringToToughCookie(c));

        const cookies = [...sessionCookie, ...parsedPreHooksCookies, ...parsedPostHooksCookies]
            .filter((c): c is CookieObject => typeof c !== 'undefined' && c !== null)
            .map((c) => ({ ...c, url: c.domain ? undefined : request.url }));

        await this.browserPool.injectPageState(page, { cookies });
    }

    /**
     * Marks session bad on navigation timeout, and stops in-flight page loading on any navigation error.
     */
    async #handleNavigationTimeout(crawlingContext: BrowserCrawlingContext, error: Error): Promise<void> {
        const { session, page } = crawlingContext;

        // Fire-and-forget: no user code will run on this page after a failed navigation.
        // Swallow rejections: the page may already be detached.
        void page.evaluate(() => window.stop()).catch(() => {});

        if (isNavigationTimeoutError(error)) {
            session?.markBad();
            // The driver was handed the remaining window (usually shorter than `navigationTimeoutSecs` once the
            // hooks have run), so it names that value in its own error; report the configured window instead.
            throw new TimeoutError(`Navigation timed out after ${this.#navigationTimeoutMillis / 1000} seconds.`);
        }
    }

    /**
     * Transforms proxy-related errors to `SessionError`.
     */
    #throwIfProxyError(error: Error) {
        if (this.isProxyError(error)) {
            throw new SessionError(this.getMessageFromError(error));
        }
    }

    protected abstract navigationHandler(
        crawlingContext: BrowserCrawlingContext<Page, Response>,
        gotoOptions: GoToOptions,
    ): Promise<Context['response'] | null | undefined>;

    async #processResponse(response: Response | undefined, crawlingContext: BrowserCrawlingContext): Promise<void> {
        const { session, request, page } = crawlingContext;

        if (typeof response === 'object' && typeof response.status === 'function') {
            const status: number = response.status();

            this.statistics.registerStatusCode(status);

            // Ahead of the error-status throw below: a 429 the user opted into treating as an error is still a
            // rate limit the domain should back off from.
            if (status === 429) {
                // Both drivers lower-case header names and join duplicates, so a plain lookup is enough.
                const retryAfter = response.headers?.()['retry-after'];
                if (this.recordDomainRateLimit(crawlingContext.request.url, retryAfter)) {
                    throw new RequestThrottledError(`${crawlingContext.request.url} responded with 429.`);
                }
            }

            if (this.isErrorStatusCode(status)) {
                if (this.additionalHttpErrorStatusCodes.has(status)) {
                    throw new Error(`${status} - Error status code was set by user.`);
                }

                throw new Error(`${status} - Internal Server Error`);
            }
        }

        if (this.sessionPool && response && session) {
            if (typeof response === 'object' && typeof response.status === 'function') {
                this.throwOnBlockedRequest(response.status());
            } else {
                this.log.debug('Got a malformed Browser response.', { request, response });
            }
        }

        request.loadedUrl = await page.url();
    }

    /**
     * Closes the browsers of a pool the crawler owns, so a finished run leaves none behind. The pool itself is
     * crawler-lifetime and survives — destroying it here would hand a repeated `run()` a dead pool.
     */
    override async teardown(): Promise<void> {
        await this.#browserPoolDep.ifOwned((pool) => pool.releaseAllBrowsers());
        await super.teardown();
    }

    override async destroy(): Promise<void> {
        await super.destroy();
        await this.#browserPoolDep.ifOwned((pool) => pool.destroy());
    }
}

/**
 * Extracts URLs from a given page.
 * @ignore
 */
export async function extractUrlsFromPage(
    // eslint-disable-next-line @typescript-eslint/no-unsafe-function-type
    page: { $$eval: Function },
    selector: string,
    baseUrl: string,
): Promise<string[]> {
    const urls =
        (await page.$$eval(selector, (linkEls: HTMLLinkElement[]) =>
            linkEls.map((link) => link.getAttribute('href')).filter((href) => !!href),
        )) ?? [];
    const [base] = await page.$$eval('base', (els: HTMLLinkElement[]) => els.map((el) => el.getAttribute('href')));
    const absoluteBaseUrl = base && tryAbsoluteURL(base, baseUrl);

    if (absoluteBaseUrl) {
        baseUrl = absoluteBaseUrl;
    }

    return urls
        .map((href: string) => {
            // Throw a meaningful error when only a relative URL would be extracted instead of waiting for the Request to fail later.
            const isHrefAbsolute = /^[a-z][a-z0-9+.-]*:/.test(href); // Grabbed this in 'is-absolute-url' package.
            if (!isHrefAbsolute && !baseUrl) {
                throw new Error(
                    `An extracted URL: ${href} is relative and options.baseUrl is not set. ` +
                        'Use options.baseUrl in enqueueLinks() to automatically resolve relative URLs.',
                );
            }

            return baseUrl ? tryAbsoluteURL(href, baseUrl) : href;
        })
        .filter((href: string | undefined) => !!href);
}
