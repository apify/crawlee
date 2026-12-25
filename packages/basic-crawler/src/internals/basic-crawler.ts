import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

import type {
    AddRequestsBatchedOptions,
    AddRequestsBatchedResult,
    CrawleeLogger,
    DatasetExportOptions,
    EventStatusMessageData,
    IProxyConfiguration,
    IRequestLoader,
    IRequestManager,
    RequestOptions,
    RequestsLike,
    Source,
    StorageIdentifier,
    StorageWritePolicy,
} from '@crawlee/core';
import {
    bindMethodsToServiceLocator,
    claimOrderedName,
    Configuration,
    createStorageTransaction,
    Request,
    CriticalError,
    currentStorageTransaction,
    Dataset,
    EnqueueStrategy,
    EventType,
    getObjectType,
    KeyValueStore,
    log,
    markBuiltBy,
    registerOrderedOwner,
    NonRetryableError,
    OwnedOrInjected,
    purgeDefaultStorages,
    RequestManagerTandem,
    RequestQueue,
    ServiceLocator,
    serviceLocator,
    SessionError,
    validators,
    withDirectStorageAccess,
} from '@crawlee/core';
import { BaseHttpClient, FetchHttpClient } from '@crawlee/http-client';
import type {
    Awaitable,
    Dictionary,
    IHttpClient,
    ISession,
    ISessionPool,
    SetStatusMessageOptions,
    StorageBackend,
} from '@crawlee/types';
import {
    filterUrl,
    isAllowedUrlScheme,
    isAsyncIterable,
    isIterable,
    matchesEnqueueStrategy,
    parseArgument,
    ROTATE_PROXY_ERRORS,
    schemas,
    UNSUPPORTED_SCHEME_MESSAGE,
} from '@crawlee/utils/internal';
import { RobotsTxtFile } from '@crawlee/utils';
import type { ReadonlyDeep } from 'type-fest';
import { z } from 'zod';

import { KEY_VALUE_STORE_KEY_REGEX } from '@apify/consts';
import { LruCache } from '@apify/datastructures';
import {
    addTimeoutToPromise,
    extendTimeout,
    storage as timeoutStorage,
    suspendTimeout,
    TimeoutError,
    tryCancel,
} from '@apify/timeout';
import { cryptoRandomObjectId } from '@apify/utilities';

import type { AutoscaledPoolOptions, TaskLoopPredicates } from './autoscaling/autoscaled-pool.js';
import type { ConcurrencySystemOptions, IConcurrencySystem } from './autoscaling/concurrency-system.js';
import { ConcurrencySystem } from './autoscaling/concurrency-system.js';
import type { FinalStatistics } from './autoscaling/system-status.js';
import { mergeCookies } from './cookie-utils.js';
import type { CleanupRegistrar, ContextMiddleware } from './crawlers/context-pipeline.js';
import { ContextPipeline } from './crawlers/context-pipeline.js';
import type { CrawlingContext, TypedRequestsLike } from './crawlers/crawler-commons.js';
import type { CrawlingRequestData, SkippedRequestReason } from './crawling-request.js';
import { CrawlingRequest, RequestState } from './crawling-request.js';
import {
    ContextPipelineCleanupError,
    DownloadStartedError,
    ContextPipelineInterruptedError,
    MissingSessionError,
    NavigationSkippedError,
    PersistentRateLimitError,
    ContextPipelineInitializationError,
    RequestHandlerError,
    RequestThrottledError,
    RetryRequestError,
} from './errors.js';
import type { IStatistics, StatisticState } from './crawlers/statistics.js';
import { Statistics } from './crawlers/statistics.js';
import type { EnqueueUrlsOptions, SkippedRequestCallback } from './enqueue-links/index.js';
import {
    applyRequestTransform,
    constructUrlPatternObjects,
    createRequestOptions,
    createSkippedRequestArgs,
    filterRequestOptionsByPatterns,
} from './enqueue-links/index.js';
import { parseRetryAfterHeader } from './http.js';
import { CrawlerRun } from './crawler-run.js';
import { navigationDeadlineKey, type RequestTimeoutContext, timeoutExpiredKey } from './request-timeout.js';
import { createSendRequest } from './send-request.js';
import type { GetUserDataFromRequest, RouterHandler, RouterRoutes } from './router.js';
import { Router, validateUserData } from './router.js';
import { BLOCKED_STATUS_CODES } from './session-pool/consts.js';
import { Session } from './session-pool/session.js';
import { SessionPool } from './session-pool/session-pool.js';
import { ThrottlingRequestManager } from './throttling-request-manager.js';

class LazyDefaultHttpClient extends BaseHttpClient {
    readonly #delegatePromise: Promise<BaseHttpClient>;

    constructor(options?: { logger?: CrawleeLogger }) {
        super(options);
        this.#delegatePromise = import('@crawlee/impit-client')
            .then(({ ImpitHttpClient }) => new ImpitHttpClient(options))
            .catch(() => {
                (options?.logger ?? log).warning(
                    'Optional dependency @crawlee/impit-client is not installed. ' +
                        'Falling back to native fetch — proxies are not supported and browser fingerprinting is unavailable.',
                );
                return new FetchHttpClient(options);
            });
    }

    protected fetch(): Promise<Response> {
        throw new Error('LazyDefaultHttpClient delegates `sendRequest` entirely; `fetch` is never called.');
    }

    override async sendRequest(...args: Parameters<BaseHttpClient['sendRequest']>): Promise<Response> {
        return (await this.#delegatePromise).sendRequest(...args);
    }
}

export interface BasicCrawlingContext<UserData extends Dictionary = Dictionary> extends CrawlingContext<UserData> {}

/**
 * Since there's no set number of seconds before the container is terminated after
 * a migration event, we need some reasonable number to use for RequestList persistence.
 * Once a migration event is received, the crawler will be paused, and it will wait for
 * this long before persisting the RequestList state. This should allow most healthy
 * requests to finish and be marked as handled, thus lowering the amount of duplicate
 * results after migration.
 * @ignore
 */
const SAFE_MIGRATION_WAIT_SECS = 20;

// The request timeout plumbing (the window helper and the context symbols) lives in its own module.
export { navigationDeadlineKey, remainingNavigationWindowMillis } from './request-timeout.js';

const urlPatternSchema = z.union([
    z.string(),
    z.instanceof(RegExp),
    schemas.objectWithKeys(['glob']),
    schemas.objectWithKeys(['regexp']),
]);

// `looseObject` (rather than `strictObject`) lets subclasses forward their own extraction-only options
// (e.g. `selector`) straight through without having to strip them out first.
const addRequestsOptionsSchema = z.looseObject({
    forefront: z.boolean().optional(),
    cache: z.boolean().optional(),
    waitForAllRequestsToBeAdded: z.boolean().optional(),
    batchSize: schemas.anyNumber.optional(),
    waitBetweenBatchesMillis: schemas.anyNumber.optional(),
    maxNewRequests: schemas.anyNumber.optional(),
    limit: schemas.anyNumber.optional(),
    baseUrl: z.string().optional(),
    userData: schemas.anyObject.optional(),
    label: z.string().optional(),
    sessionId: z.string().optional(),
    skipNavigation: z.boolean().optional(),
    include: schemas.arrayOf(urlPatternSchema, 'URL patterns').min(1).optional(),
    exclude: schemas.arrayOf(urlPatternSchema, 'URL patterns').optional(),
    transformRequestFunction: schemas.anyFunction.optional(),
    strategy: z.enum(EnqueueStrategy).optional(),
    onSkippedRequest: schemas.anyFunction.optional(),
});

/** The in-flight context, carrying the timeout slots (see `#withRequestTimeout`). */
type PendingCrawlingContext = { request: CrawlingRequest } & Partial<CrawlingContext> & RequestTimeoutContext;

export type RequestHandler<Context extends CrawlingContext = CrawlingContext> = (inputs: Context) => Awaitable<void>;

/**
 * An error handler receives the crawling context and the error that was thrown while processing the request.
 *
 * Unlike the {@apilink RequestHandler}, an error handler may run before the context pipeline has finished
 * building the full context (e.g. when navigation or session setup fails). Therefore only `BaseContext` is
 * guaranteed to be present, while the extra properties added by the pipeline and `extendContext` (the
 * difference between `BaseContext` and `ExtendedContext`) are only available as a `Partial`.
 */
export type ErrorHandler<
    BaseContext extends CrawlingContext = CrawlingContext,
    ExtendedContext extends BaseContext = BaseContext,
> = (inputs: BaseContext & Partial<ExtendedContext>, error: Error) => Awaitable<void>;

export interface StatusMessageCallbackParams<
    Context extends CrawlingContext = BasicCrawlingContext,
    Crawler extends BasicCrawler<any, any, any, any> = BasicCrawler<Context>,
> {
    state: StatisticState;
    crawler: Crawler;
    previousState: StatisticState;
    message: string;
}

export type StatusMessageCallback<
    Context extends CrawlingContext = BasicCrawlingContext,
    Crawler extends BasicCrawler<any, any, any, any> = BasicCrawler<Context>,
> = (params: StatusMessageCallbackParams<Context, Crawler>) => Awaitable<void>;

export type RequireContextPipeline<
    DefaultContextType extends CrawlingContext,
    FinalContextType extends DefaultContextType,
> = DefaultContextType extends FinalContextType
    ? {}
    : { contextPipelineBuilder: () => ContextPipeline<CrawlingContext, FinalContextType> };

export interface BasicCrawlerOptions<
    Context extends CrawlingContext = CrawlingContext,
    ContextExtension = Dictionary<never>,
    ExtendedContext extends Context = Context & ContextExtension,
    Routes extends Record<keyof Routes, Dictionary> = Record<string, GetUserDataFromRequest<Context['request']>>,
    StatisticStateExtension extends object = {},
> {
    /**
     * User-provided function that performs the logic of the crawler. It is called for each URL to crawl.
     *
     * The function receives the {@apilink BasicCrawlingContext} as an argument,
     * where the {@apilink BasicCrawlingContext.request|`request`} represents the URL to crawl.
     *
     * The function must return a promise, which is then awaited by the crawler.
     *
     * If the function throws an exception, the crawler will try to re-crawl the
     * request later, up to the {@apilink BasicCrawlerOptions.maxRequestRetries|`maxRequestRetries`} times.
     * If all the retries fail, the crawler calls the function
     * provided to the {@apilink BasicCrawlerOptions.failedRequestHandler|`failedRequestHandler`} parameter.
     * To make this work, we should **always**
     * let our function throw exceptions rather than catch them.
     * The exceptions are logged to the request using the
     * {@apilink CrawlingRequest.pushErrorMessage|`request.pushErrorMessage()`} function.
     */
    requestHandler?: RouterHandler<ExtendedContext, Routes> | RequestHandler<ExtendedContext>;

    /**
     * Allows the user to extend the crawling context with custom functionality (helpers, references, etc.).
     *
     * `extendContext` runs *before* navigation, so the returned members are visible to the
     * `preNavigationHooks`, `postNavigationHooks`, and the `requestHandler` alike. As a consequence,
     * the `context` passed to `extendContext` is the pre-navigation {@apilink CrawlingContext} and does
     * **not** include navigation-dependent members (e.g. `page`, `response`, `$`, `body`). If you need
     * those, use a `postNavigationHook` or the `requestHandler` instead.
     *
     * The second argument is the same {@apilink CleanupRegistrar|`onCleanup`} registrar used by
     * {@apilink ContextPipeline.compose}. Use it to register teardown callbacks that run after the
     * request handler or a pipeline failure, in reverse registration order.
     *
     * **Example usage:**
     *
     * ```javascript
     * import { BasicCrawler } from 'crawlee';
     *
     * // Create a crawler instance
     * const crawler = new BasicCrawler({
     *     extendContext(context) => ({
     *         async customHelper() {
     *             await context.pushData({ url: context.request.url })
     *         }
     *     }),
     *     async requestHandler(context) {
     *         await context.customHelper();
     *     },
     * });
     * ```
     */
    extendContext?: ContextMiddleware<CrawlingContext, ContextExtension>;

    /**
     * *Intended for BasicCrawler subclasses*. Prepares a context pipeline that transforms the initial crawling context into the shape given by the `Context` type parameter.
     *
     * The option is not required if your crawler subclass does not extend the crawling context with custom information or helpers.
     */
    contextPipelineBuilder?: () => ContextPipeline<CrawlingContext, Context>;

    /**
     * Static list of URLs to be processed.
     *
     * @deprecated Use the `requestManager` option instead. To combine a read-only loader (such as a `RequestList`)
     * with a writable queue, build a tandem with {@apilink IRequestLoader.toTandem|`requestList.toTandem(requestQueue)`}
     * and pass the result as `requestManager`. When both `requestList` and `requestQueue` are provided, they are
     * combined into a tandem automatically.
     */
    requestList?: IRequestLoader;

    /**
     * Dynamic queue of URLs to be processed. This is useful for recursive crawling of websites.
     *
     * @deprecated Use the `requestManager` option instead. A `RequestQueue` is itself a request manager, so you can
     * pass it directly as `requestManager`.
     */
    requestQueue?: RequestQueue;

    /**
     * Manager of requests that should be processed by the crawler. Mutually exclusive with the deprecated
     * `requestQueue` and `requestList` options.
     *
     * If not provided, the crawler will open the default {@apilink RequestQueue} when it is first needed.
     */
    requestManager?: IRequestManager;

    /**
     * Timeout in which the function passed as {@apilink BasicCrawlerOptions.requestHandler|`requestHandler`} needs to finish, in seconds.
     * @default 60
     */
    requestHandlerTimeoutSecs?: number;

    /**
     * User-provided function that allows modifying the request object before it gets retried by the crawler.
     * It's executed before each retry for the requests that failed less than {@apilink BasicCrawlerOptions.maxRequestRetries|`maxRequestRetries`} times.
     *
     * The function receives the {@apilink BasicCrawlingContext} as the first argument,
     * where the {@apilink BasicCrawlingContext.request|`request`} corresponds to the request to be retried.
     * Second argument is the `Error` instance that
     * represents the last error thrown during processing of the request.
     */
    errorHandler?: ErrorHandler<CrawlingContext, ExtendedContext>;

    /**
     * A function to handle requests that failed more than {@apilink BasicCrawlerOptions.maxRequestRetries|`maxRequestRetries`} times.
     *
     * The function receives the {@apilink BasicCrawlingContext} as the first argument,
     * where the {@apilink BasicCrawlingContext.request|`request`} corresponds to the failed request.
     * Second argument is the `Error` instance that
     * represents the last error thrown during processing of the request.
     */
    failedRequestHandler?: ErrorHandler<CrawlingContext, ExtendedContext>;

    /**
     * Specifies the maximum number of retries allowed for a request if its processing fails.
     * This includes retries due to navigation errors, session/proxy errors, or errors thrown from user-supplied
     * functions (`requestHandler`, `preNavigationHooks`, `postNavigationHooks`).
     * @default 3
     */
    maxRequestRetries?: number;

    /**
     * Indicates how much time (in seconds) to wait before crawling another same domain request. Subdomains are
     * paced together with the site they belong to.
     *
     * Offered to the crawler's request manager as a `minIntervalEverywhere` {@apilink PacingSignal}; a manager that
     * already paces every domain it dispatches to takes it, so no domain ends up with two clocks. Otherwise the
     * crawler wraps its request manager in a {@apilink ThrottlingRequestManager} of its own.
     * @default 0
     */
    sameDomainDelaySecs?: number;

    /**
     * Maximum number of pages that the crawler will open. The crawl will stop when this limit is reached.
     * This value should always be set in order to prevent infinite loops in misconfigured crawlers.
     * > *NOTE:* In cases of parallel crawling, the actual number of pages visited might be slightly higher than this value.
     */
    maxRequestsPerCrawl?: number;

    /**
     * Maximum depth of the crawl. If not set, the crawl will continue until all requests are processed.
     * Setting this to `0` will only process the initial requests, skipping all links enqueued by `crawlingContext.enqueueLinks` and `crawlingContext.addRequests`.
     * Passing `1` will process the initial requests and all links enqueued by `crawlingContext.enqueueLinks` and `crawlingContext.addRequests` in the handler for initial requests.
     */
    maxCrawlDepth?: number;

    /**
     * Lets you override the predicates that steer the crawler's task loop: `isTaskReadyFunction` (may another request
     * start?) and `isFinishedFunction` (is the crawl over?). The task itself — fetching a request and running it
     * through the pipeline — is owned by the crawler and cannot be overridden.
     *
     * Concurrency is configured elsewhere — through the `minConcurrency`/`maxConcurrency`/`maxRequestsPerMinute`
     * shortcuts, or a {@apilink BasicCrawlerOptions.concurrencySystem|`concurrencySystem`} for finer control.
     */
    taskLoopOptions?: TaskLoopPredicates;

    /**
     * A pre-configured concurrency governor — the component that decides whether there is free compute for one more
     * task. Typically a {@apilink ConcurrencySystem}, though any {@apilink IConcurrencySystem} is accepted. All
     * scaling configuration (min/max/desired concurrency, scaling ratios, `maxTasksPerMinute`, snapshotter tuning)
     * lives on the instance itself.
     *
     * Inject the *same* instance into several concurrent crawlers to cap their **combined** concurrency against a
     * single budget. Each crawler still builds and drives its own {@apilink AutoscaledPool}; only the load/scaling
     * accounting is shared.
     *
     * Mutually exclusive with the `minConcurrency`/`maxConcurrency`/`initialConcurrency`/`maxRequestsPerMinute`
     * shortcuts, which configure the default system this one replaces — combining the two throws.
     *
     * You own a supplied system's lifecycle: `start()` it before `run()` (which throws otherwise) and `stop()` it once
     * every crawler borrowing it has finished. The crawler does neither on your behalf.
     */
    concurrencySystem?: IConcurrencySystem;

    /**
     * Sets the minimum concurrency (parallelism) for the crawl. Shortcut for the
     * {@apilink ConcurrencySystemOptions.minConcurrency|`minConcurrency`} option of the crawler's default
     * {@apilink ConcurrencySystem}.
     * > *WARNING:* If we set this value too high with respect to the available system memory and CPU, our crawler will run extremely slow or crash.
     * If not sure, it's better to keep the default value and the concurrency will scale up automatically.
     */
    minConcurrency?: number;

    /**
     * Sets the maximum concurrency (parallelism) for the crawl. Shortcut for the
     * {@apilink ConcurrencySystemOptions.maxConcurrency|`maxConcurrency`} option of the crawler's default
     * {@apilink ConcurrencySystem}.
     */
    maxConcurrency?: number;

    /**
     * Sets the concurrency (parallelism) the crawl starts with, before any scaling happens. Shortcut for the
     * {@apilink ConcurrencySystemOptions.desiredConcurrency|`desiredConcurrency`} option of the crawler's default
     * {@apilink ConcurrencySystem}. Defaults to `minConcurrency`.
     */
    initialConcurrency?: number;

    /**
     * The maximum number of requests per minute the crawler should run.
     * By default, this is set to `Infinity`, but we can pass any positive, non-zero integer.
     * Shortcut for the {@apilink ConcurrencySystemOptions.maxTasksPerMinute|`maxTasksPerMinute`} option of the
     * crawler's default {@apilink ConcurrencySystem}.
     */
    maxRequestsPerMinute?: number;

    /**
     * Allows to keep the crawler alive even if the {@apilink RequestQueue} gets empty.
     * By default, the `crawler.run()` will resolve once the queue is empty. With `keepAlive: true` it will keep running,
     * waiting for more requests to come.
     *
     * `crawler.stop()` only stops the crawler from dispatching new requests — it does not wait for or drain
     * requests already sitting in the queue. If this crawler is fed by another crawler or an external producer,
     * calling `stop()` as soon as the producer finishes can abandon requests the producer already enqueued but
     * this crawler had not yet picked up.
     *
     * To shut down only once the queue is genuinely empty and the producer has stopped, override
     * {@apilink BasicCrawlerOptions.taskLoopOptions|`taskLoopOptions.isFinishedFunction`} to check both
     * `(await requestManager.checkReadiness()).status === 'finished'` and the producer's own running/finished flag.
     */
    keepAlive?: boolean;

    /**
     * An existing session pool instance to use. When provided, the crawler will use this pool directly instead of
     * creating a new one, enabling session sharing across multiple crawlers. The crawler will not tear down a shared
     * pool — the caller is responsible for its lifecycle.
     *
     * Accepts the built-in {@apilink SessionPool} or any object implementing the {@apilink ISessionPool} interface,
     * so custom session-management strategies can be plugged in.
     */
    sessionPool?: ISessionPool;

    /**
     * Defines the length of the interval for calling the `setStatusMessage` in seconds.
     */
    statusMessageLoggingInterval?: number;

    /**
     * Allows overriding the default status message. The callback needs to call `crawler.setStatusMessage()` explicitly.
     * The default status message is provided in the parameters.
     *
     * ```ts
     * const crawler = new CheerioCrawler({
     *     statusMessageCallback: async (ctx) => {
     *         return ctx.crawler.setStatusMessage(`this is status message from ${new Date().toISOString()}`, { level: 'INFO' }); // log level defaults to 'DEBUG'
     *     },
     *     statusMessageLoggingInterval: 1, // defaults to 10s
     *     async requestHandler({ $, enqueueLinks, request, log }) {
     *         // ...
     *     },
     * });
     * ```
     */
    statusMessageCallback?: StatusMessageCallback;

    /**
     * HTTP status codes that indicate the session should be retired.
     *
     * A 429 from a domain covered by a {@apilink ThrottlingRequestManager} is handled as a rate limit before
     * this is consulted, so removing 429 here only affects domains that manager does not cover.
     *
     * @default [401, 403, 429]
     */
    blockedStatusCodes?: number[];

    /**
     * If set to `true`, the crawler will automatically try to bypass any detected bot protection.
     *
     * Currently supports:
     * - [**Cloudflare** Bot Management](https://www.cloudflare.com/products/bot-management/)
     * - [**AWS WAF** Challenge and CAPTCHA](https://docs.aws.amazon.com/waf/latest/developerguide/waf-captcha-and-challenge.html)
     * - [**Google Search** Rate Limiting](https://www.google.com/sorry/)
     * - **Imperva Incapsula**
     *
     * Blocking is detected from the HTTP response, so this option only takes effect in the HTTP and browser
     * crawlers. A plain {@apilink BasicCrawler} has no blocking detection and ignores it.
     */
    retryOnBlocked?: boolean;

    /**
     * If set to `true`, the crawler will automatically try to fetch the robots.txt file for each domain,
     * and skip those that are not allowed. This also prevents disallowed URLs to be added via `enqueueLinks`.
     *
     * If an object is provided, it may contain a `userAgent` property to specify which user-agent
     * should be used when checking the robots.txt file. If not provided, the default user-agent `*` will be used.
     */
    respectRobotsTxtFile?: boolean | { userAgent?: string };

    /**
     * When a request is skipped for some reason, you can use this callback to act on it.
     * This is currently fired for requests skipped
     * 1. based on robots.txt file,
     * 2. because they don't match enqueueLinks filters,
     * 3. because they are redirected to a URL that doesn't match the enqueueLinks strategy,
     * 4. because the {@apilink BasicCrawlerOptions.maxRequestsPerCrawl|`maxRequestsPerCrawl`} limit has been reached,
     * 5. or by {@apilink RestrictedCrawlingContext.skipRequest|`context.skipRequest()`}.
     */
    onSkippedRequest?: SkippedRequestCallback;

    /**
     * A preconfigured statistics instance. When provided, the crawler records into it instead of building its own and
     * will not `reset()` it between `run()` calls. Accepts the built-in {@apilink Statistics} or any object
     * implementing {@apilink IStatistics}.
     *
     * Custom fields declared via {@apilink StatisticsOptions.stateExtension|`stateExtension`} are carried over to
     * {@apilink BasicCrawler.statistics|`crawler.statistics.state`}:
     *
     * ```ts
     * const statistics = new Statistics({ stateExtension: { defaultState: { productsFound: 0 } } });
     *
     * const crawler = new BasicCrawler({
     *     statistics,
     *     requestHandler: async () => {
     *         statistics.state.productsFound++;
     *     },
     * });
     *
     * await crawler.run();
     * // the custom fields are typed on `crawler.statistics` too
     * console.log(crawler.statistics.state.productsFound);
     * ```
     */
    statistics?: IStatistics<StatisticStateExtension>;

    /**
     * HTTP client implementation for the `sendRequest` context helper and for plain HTTP crawling.
     * Defaults to {@apilink ImpitHttpClient} when `@crawlee/impit-client` is installed, otherwise {@apilink FetchHttpClient}.
     */
    httpClient?: IHttpClient;

    /**
     * If set, the crawler will be configured for all connections to use
     * the Proxy URLs provided and rotated according to the configuration.
     */
    proxyConfiguration?: IProxyConfiguration;

    /**
     * Custom configuration to use for this crawler.
     * If provided, the crawler will use its own ServiceLocator instance instead of the global one.
     */
    configuration?: Configuration;

    /**
     * Custom storage backend to use for this crawler.
     * If provided, the crawler will use its own ServiceLocator instance instead of the global one.
     */
    storageBackend?: StorageBackend;

    /**
     * Custom logger to use for this crawler.
     * If provided, the crawler will use its own ServiceLocator instance instead of the global one.
     */
    logger?: CrawleeLogger;

    /**
     * A unique identifier for the crawler instance. This ID is used to isolate the state returned by
     * {@apilink BasicCrawler.useState|`crawler.useState()`} from other crawler instances. The state is stored
     * under the `CRAWLEE_STATE_{id}` key.
     *
     * Without an `id`, the crawler uses its creation index, such as `'0'`, so every crawler instance has its
     * own state. To make sure a crawler finds its state again after a script restart (e.g., during Apify
     * migrations), provide a stable, unique ID for each crawler instance. A warning is logged when more than one
     * crawler without an `id` uses `useState()`.
     * Two live crawler instances in the same process cannot use the same ID; the ID is freed by
     * {@apilink BasicCrawler.destroy|`destroy()`} (or `await using`).
     * Explicit IDs share one namespace with the generated ones, so avoid explicit IDs like `'0'` or `'1'`.
     *
     * To share state between crawler instances, use the standalone {@apilink useState|`useState()`} function.
     *
     * The ID is also used in the key-value store keys of the statistics, session pool and other components the
     * crawler creates, so it may only contain the characters `a-zA-Z0-9!-_.'()`.
     */
    id?: string;

    /**
     * Makes the storage writes performed while handling a request atomic with respect to the request
     * succeeding: they are recorded in a {@apilink StorageTransaction} spanning the whole request
     * lifecycle and only applied when the request handler succeeds, so a thrown handler leaves no partial
     * writes behind and a retry does not double-write. Reads within the handler see its own writes.
     *
     * `false` disables the mechanism entirely; an object overrides the per-storage-type
     * {@apilink StorageWritePolicy} (e.g. `{ requestQueue: 'deferred' }` for all-or-nothing enqueues).
     * {@apilink withDirectStorageAccess} is the per-call-site escape hatch; `useState()` is deliberately
     * *not* transactional.
     *
     * @default true
     */
    transactionalStorage?: boolean | Partial<StorageWritePolicy>;

    /**
     * An array of HTTP response [Status Codes](https://developer.mozilla.org/en-US/docs/Web/HTTP/Status) to be excluded from error consideration.
     * By default, status codes >= 500 trigger errors.
     */
    ignoreHttpErrorStatusCodes?: number[];

    /**
     * An array of additional HTTP response [Status Codes](https://developer.mozilla.org/en-US/docs/Web/HTTP/Status) to be treated as errors.
     * By default, status codes >= 500 trigger errors.
     */
    additionalHttpErrorStatusCodes?: number[];
}

/**
 * Provides a simple framework for parallel crawling of web pages.
 * The URLs to crawl are fed either from a static list of URLs
 * or from a dynamic queue of URLs enabling recursive crawling of websites.
 *
 * `BasicCrawler` is a low-level tool that requires the user to implement the page
 * download and data extraction functionality themselves.
 * If we want a crawler that already facilitates this functionality,
 * we should consider using {@apilink CheerioCrawler}, {@apilink PuppeteerCrawler} or {@apilink PlaywrightCrawler}.
 *
 * `BasicCrawler` invokes the user-provided {@apilink BasicCrawlerOptions.requestHandler|`requestHandler`}
 * for each {@apilink Request} object, which represents a single URL to crawl.
 * The {@apilink Request} objects are fed from the {@apilink IRequestManager|request manager} provided via the
 * {@apilink BasicCrawlerOptions.requestManager|`requestManager`} constructor option (a {@apilink RequestQueue} is
 * itself a request manager). If no `requestManager` is provided, the crawler opens the default {@apilink RequestQueue}
 * either when the {@apilink BasicCrawler.addRequests|`crawler.addRequests()`} function is called, or if the `requests`
 * parameter (representing the initial requests) of the {@apilink BasicCrawler.run|`crawler.run()`} function is provided.
 *
 * To read requests from a read-only source such as a {@apilink RequestList} or {@apilink SitemapRequestLoader} while
 * still being able to enqueue new ones, combine the loader with a queue into a {@apilink RequestManagerTandem} using
 * {@apilink IRequestLoader.toTandem|`requestLoader.toTandem()`} and pass the result as `requestManager`. The tandem
 * first processes URLs from the loader and automatically enqueues them into the queue, ensuring a single URL is not
 * crawled multiple times.
 *
 * > The legacy {@apilink BasicCrawlerOptions.requestList|`requestList`} and
 * > {@apilink BasicCrawlerOptions.requestQueue|`requestQueue`} options are deprecated. They are still accepted and
 * > folded into a single `requestManager` (combined into a tandem when both are given), but new code should use
 * > `requestManager` directly.
 *
 * The crawler finishes if there are no more {@apilink Request} objects to crawl.
 *
 * The crawler keeps `minConcurrency` requests in flight even while the system is overloaded, and dispatches
 * additional ones only when there is enough free CPU and memory available, as judged by its
 * {@apilink ConcurrencySystem}.
 * Concurrency is tuned via the {@apilink BasicCrawlerOptions.minConcurrency|`minConcurrency`},
 * {@apilink BasicCrawlerOptions.maxConcurrency|`maxConcurrency`} and
 * {@apilink BasicCrawlerOptions.maxRequestsPerMinute|`maxRequestsPerMinute`} shortcuts, or, for finer control, by
 * injecting a pre-configured {@apilink BasicCrawlerOptions.concurrencySystem|`concurrencySystem`}.
 *
 * **Example usage:**
 *
 * ```javascript
 * import { BasicCrawler, Dataset } from 'crawlee';
 *
 * // Create a crawler instance
 * const crawler = new BasicCrawler({
 *     async requestHandler({ request, sendRequest }) {
 *         // 'request' contains an instance of the Request class
 *         // Here we simply fetch the HTML of the page and store it to a dataset
 *         const { body } = await sendRequest({
 *             url: request.url,
 *             method: request.method,
 *             body: request.payload,
 *             headers: request.headers,
 *         });
 *
 *         await Dataset.pushData({
 *             url: request.url,
 *             html: body,
 *         })
 *     },
 * });
 *
 * // Enqueue the initial requests and run the crawler
 * await crawler.run([
 *     'http://www.example.com/page-1',
 *     'http://www.example.com/page-2',
 * ]);
 * ```
 * @category Crawlers
 */

/**
 * Identifies a crawler instance for storage aliasing, `useState()` and status-message events.
 */
interface CrawlerIdentity {
    /**
     * 0-based instantiation order across all crawlers in the process.
     * Note that the value can be subject to race conditions between different script invocations.
     */
    readonly instanceIndex: number;
    /** The user-supplied `id` option, or a fallback derived from `instanceIndex`. */
    readonly id: string;
    /** Whether `id` came from the user (as opposed to being derived from `instanceIndex`). */
    readonly hasExplicitId: boolean;
}

/** The alias `RequestQueue.open()` resolves the default request queue to. */
const DEFAULT_STORAGE_ALIAS = '__default__';

export class BasicCrawler<
    Context extends CrawlingContext = CrawlingContext,
    ContextExtension = Dictionary<never>,
    ExtendedContext extends Context = Context & ContextExtension,
    Routes extends Record<keyof Routes, Dictionary> = Record<string, GetUserDataFromRequest<Context['request']>>,
    StatisticStateExtension extends object = {},
> {
    static readonly #CRAWLEE_STATE_KEY = 'CRAWLEE_STATE';

    /** Settles once this crawler's `useState()` record is claimed - see {@apilink claimOrderedName}. */
    #stateClaim?: Promise<string>;

    /**
     * Tracks the number of crawler instances created. The first crawler uses the default
     * request queue; subsequent ones get their own queue via a unique alias so they don't
     * collide.
     */
    static #instanceCount = 0;

    /**
     * IDs of live crawlers, mapped to the identity of the crawler holding each. Explicit and generated IDs share
     * this namespace.
     */
    static readonly #idsInUse = new Map<string, CrawlerIdentity>();

    /** Backs the {@apilink BasicCrawler.statistics|`statistics`} getter. */
    #statisticsDep: OwnedOrInjected<IStatistics<StatisticStateExtension>, Statistics<StatisticStateExtension>>;

    /**
     * The statistics instance collecting the crawler's run statistics - either the injected `statistics` option or a
     * crawler-built default. Typed as {@apilink IStatistics} so custom implementations can be plugged in.
     */
    get statistics(): IStatistics<StatisticStateExtension> {
        return this.#statisticsDep.value;
    }

    #requestManager?: IRequestManager;

    /**
     * The main request-handling component of the crawler. It manages the requests that the crawler processes,
     * combining any provided request loader and/or queue. It's initialized during the crawler startup or lazily
     * via {@apilink BasicCrawler.getRequestManager|`getRequestManager()`}.
     */
    protected get requestManager(): IRequestManager | undefined {
        return this.#requestManager;
    }

    /** Backs the {@apilink BasicCrawler.sessionPool|`sessionPool`} getter. */
    #sessionPoolDep: OwnedOrInjected<ISessionPool, SessionPool>;

    /**
     * A reference to the underlying session pool that manages the crawler's {@apilink Session|sessions}. Typed as
     * {@apilink ISessionPool} so custom implementations can be plugged in via the `sessionPool` constructor option.
     */
    get sessionPool(): ISessionPool {
        return this.#sessionPoolDep.value;
    }

    /**
     * Whether the request-processing-time hint has already been forwarded to the request manager. The hint
     * derives only from `requestHandlerTimeoutMillis` (constant for the crawler's lifetime) and is raise-only,
     * so it only needs to be applied once, at the first async access of the manager.
     */
    #requestManagerTimeoutsApplied = false;

    /**
     * Resolves the governor for one run: either the injected
     * {@apilink BasicCrawlerOptions.concurrencySystem|`concurrencySystem`} (borrowed) or a freshly built default with
     * the concurrency shortcuts folded in (owned, so the crawler starts and stops it).
     */
    readonly #resolveConcurrencySystem: () => OwnedOrInjected<IConcurrencySystem, ConcurrencySystem>;

    /** The last run started on this instance. It outlives the run, so anything that drives one goes through `#liveRun`. */
    #run?: CrawlerRun;

    #concurrencySystem: OwnedOrInjected<IConcurrencySystem, ConcurrencySystem> | undefined;

    /** The run in progress, if any — a finished run is history and cannot be driven. */
    get #liveRun(): CrawlerRun | undefined {
        return this.#run?.isLive === true ? this.#run : undefined;
    }

    /** The run whose task loop is dispatching, if any — only that one can be paused and resumed. */
    get #dispatchingRun(): CrawlerRun | undefined {
        return this.#liveRun?.isDispatching === true ? this.#liveRun : undefined;
    }

    /** Whether a {@apilink BasicCrawler.run|`run()`} is in progress on this instance. */
    get running(): boolean {
        return this.#liveRun !== undefined;
    }

    /**
     * The concurrency governor the run in progress is booking its requests against — either the
     * {@apilink BasicCrawlerOptions.concurrencySystem|`concurrencySystem`} that was injected, or the default the
     * crawler built for itself. Read it for telemetry: `desiredConcurrency`, `currentConcurrency`, `isRunning`.
     *
     * > *NOTE:* `undefined` outside a run, and a crawler-owned default is rebuilt for every run — so read it
     * during a run rather than caching it across runs.
     *
     * {@apilink IConcurrencySystem} is deliberately read-only. Tuning concurrency *while a crawl is running* means
     * owning the instance: build a {@apilink ConcurrencySystem} yourself and inject it, then set
     * `minConcurrency`/`maxConcurrency`/`desiredConcurrency` on your own reference.
     */
    get concurrencySystem(): IConcurrencySystem | undefined {
        return this.#concurrencySystem?.value;
    }

    /**
     * A reference to the underlying {@apilink IProxyConfiguration} instance that manages the crawler's proxies.
     * Only available if used by the crawler.
     */
    readonly proxyConfiguration?: IProxyConfiguration;

    /**
     * Default {@apilink Router} instance that will be used if we don't specify any {@apilink BasicCrawlerOptions.requestHandler|`requestHandler`}.
     * See {@apilink Router.addHandler|`router.addHandler()`} and {@apilink Router.addDefaultHandler|`router.addDefaultHandler()`}.
     */
    readonly router: RouterHandler<Context, Routes> = Router.create<Context>() as unknown as RouterHandler<
        Context,
        Routes
    >;

    #basicContextPipeline?: ContextPipeline<{ request: CrawlingRequest }, CrawlingContext>;

    /**
     * The basic part of the context pipeline. Unlike the subclass pipeline, this
     * part has no major side effects (e.g. launching a browser). It also makes typing more explicit, as subclass
     * pipelines expect the basic crawler fields to already be present in the context at runtime.
     *
     * Context built with this pipeline can be passed into multiple crawler pipelines at once.
     */
    get #basicPipeline(): ContextPipeline<{ request: CrawlingRequest }, CrawlingContext> {
        this.#basicContextPipeline ??= this.#buildBasicContextPipeline();

        return this.#basicContextPipeline;
    }

    #contextPipeline?: ContextPipeline<CrawlingContext, ExtendedContext>;

    /** @internal */
    get contextPipeline(): ContextPipeline<CrawlingContext, ExtendedContext> {
        if (this.#contextPipeline === undefined) {
            this.#contextPipeline = this.#buildFinalContextPipeline();
        }

        return this.#contextPipeline;
    }

    #hasFinishedBefore = false;

    /** Whether a `run()` on this instance has already finished - a repeated one continues where it left off. */
    get hasFinishedBefore(): boolean {
        return this.#hasFinishedBefore;
    }

    #log!: CrawleeLogger;

    get log(): CrawleeLogger {
        return this.#log;
    }

    protected readonly requestHandler!: RequestHandler<ExtendedContext>;
    readonly #errorHandler?: ErrorHandler<CrawlingContext, ExtendedContext>;
    readonly #failedRequestHandler?: ErrorHandler<CrawlingContext, ExtendedContext>;
    #requestHandlerTimeoutMillis!: number;
    protected readonly internalTimeoutMillis: number;
    readonly #maxRequestRetries: number;
    readonly #maxCrawlDepth?: number;
    readonly #maxRequestsPerCrawl?: number;

    get #handledRequestsCount(): number {
        return this.statistics.state.requestsSucceeded + this.statistics.state.requestsFailed;
    }

    #statusMessageLoggingInterval: number;
    #statusMessageCallback?: StatusMessageCallback;
    protected blockedStatusCodes = new Set<number>();
    protected readonly additionalHttpErrorStatusCodes: Set<number>;
    #ignoreHttpErrorStatusCodes: Set<number>;
    /**
     * The resolved options for the crawler's own task loop — the crawler-owned `runTaskFunction`, the (possibly
     * user-overridden) ready/finished predicates and cadence/logging. Concurrency configuration lives on the
     * {@apilink ConcurrencySystem} instead, and the loop's `consumer` identity is the crawler's own, so neither is
     * settable here.
     */
    #taskLoopOptions: Omit<AutoscaledPoolOptions, 'concurrencySystem' | 'consumer'>;
    protected readonly httpClient: IHttpClient;
    protected readonly retryOnBlocked: boolean;
    #respectRobotsTxtFile: boolean | { userAgent?: string };
    /** Whether `runInStorageTransaction()` opens a transaction at all. */
    readonly #transactionalStorageEnabled: boolean;
    /** The resolved per-storage-type write policy overrides forwarded to each request's transaction. */
    readonly #storageWritePolicy: Partial<StorageWritePolicy>;
    readonly #onSkippedRequest?: SkippedRequestCallback;
    readonly #robotsTxtFileCache: LruCache<RobotsTxtFile>;
    readonly #identity: CrawlerIdentity;
    readonly #contextPipelineOptions: {
        contextPipelineBuilder?: () => ContextPipeline<CrawlingContext, Context>;
        extendContext?: ContextMiddleware<CrawlingContext, ContextExtension>;
    };

    /**
     * @internal
     */
    protected static optionsShape = {
        contextPipelineBuilder: schemas.anyObject.optional(),
        extendContext: schemas.anyFunction.optional(),

        requestList: validators.requestList.optional(),
        requestQueue: validators.requestQueue.optional(),
        requestManager: validators.requestManager.optional(),
        // Subclasses override this function instead of passing it
        // in constructor, so this validation needs to apply only
        // if the user creates an instance of BasicCrawler directly.
        requestHandler: schemas.anyFunction.optional(),
        requestHandlerTimeoutSecs: schemas.anyNumber.optional(),
        errorHandler: schemas.anyFunction.optional(),
        failedRequestHandler: schemas.anyFunction.optional(),
        maxRequestRetries: schemas.anyNumber.default(3),
        sameDomainDelaySecs: schemas.anyNumber.default(0),
        maxRequestsPerCrawl: schemas.anyNumber.optional(),
        maxCrawlDepth: schemas.anyNumber.optional(),
        // No zod default — subclasses provide their own fallback (e.g. HTTP-optimized pool options).
        taskLoopOptions: schemas.anyObject.optional(),
        concurrencySystem: schemas.anyObject.optional(),
        sessionPool: validators.sessionPool.optional(),
        proxyConfiguration: validators.proxyConfiguration.optional(),

        statusMessageLoggingInterval: schemas.anyNumber.default(10),
        statusMessageCallback: schemas.anyFunction.optional(),

        additionalHttpErrorStatusCodes: schemas.arrayOf(schemas.anyNumber, 'numbers').default(() => []),
        ignoreHttpErrorStatusCodes: schemas.arrayOf(schemas.anyNumber, 'numbers').default(() => []),

        blockedStatusCodes: schemas.arrayOf(schemas.anyNumber, 'numbers').optional(),
        retryOnBlocked: z.boolean().default(false),
        respectRobotsTxtFile: z.union([z.boolean(), schemas.anyObject]).default(false),
        transactionalStorage: z
            .union([z.boolean(), z.strictObject({ requestQueue: z.enum(['deferred', 'writeThrough']).optional() })])
            .optional(),
        onSkippedRequest: schemas.anyFunction.optional(),
        httpClient: schemas.httpClient.optional(),

        configuration: z.instanceof(Configuration).optional(),
        storageBackend: validators.storageBackend.optional(),
        logger: validators.logger.optional(),

        // AutoscaledPool shorthands
        minConcurrency: schemas.anyNumber.optional(),
        maxConcurrency: schemas.anyNumber.optional(),
        initialConcurrency: schemas.anyNumber.optional(),
        maxRequestsPerMinute: schemas.anyNumber
            .refine((value) => Number.isInteger(value) || value === Infinity, 'Expected an integer or infinite number')
            .refine((value) => value >= 1, 'Expected a number greater than or equal to 1')
            .optional(),
        keepAlive: z.boolean().optional(),

        statistics: schemas.anyObject.optional(),

        // The ID ends up in key-value store keys, so it has to be a valid part of one.
        id: z
            .string()
            .regex(KEY_VALUE_STORE_KEY_REGEX, {
                message: `Must be at most 256 characters long and only contain the following characters: a-zA-Z0-9!-_.'()`,
            })
            .optional(),
    };

    static #optionsSchema = z.strictObject(BasicCrawler.optionsShape);

    /**
     * All `BasicCrawler` parameters are passed via an options object.
     */
    constructor(
        options: BasicCrawlerOptions<Context, ContextExtension, ExtendedContext, Routes, StatisticStateExtension> &
            RequireContextPipeline<CrawlingContext, Context> = {} as any, // cast because the constructor logic handles missing `contextPipelineBuilder` - the type is just for DX
    ) {
        const parsedOptions = parseArgument(options, BasicCrawler.#optionsSchema, 'BasicCrawlerOptions');

        const {
            requestList,
            requestQueue,
            requestManager,
            maxRequestRetries,
            sameDomainDelaySecs,
            maxRequestsPerCrawl,
            maxCrawlDepth,
            taskLoopOptions = {},
            concurrencySystem,
            keepAlive,
            sessionPool,
            proxyConfiguration,

            additionalHttpErrorStatusCodes,
            ignoreHttpErrorStatusCodes,

            // Service locator options
            configuration,
            storageBackend,
            logger,

            // AutoscaledPool shorthands
            minConcurrency,
            maxConcurrency,
            initialConcurrency,
            maxRequestsPerMinute,

            blockedStatusCodes: blockedStatusCodesInput,
            retryOnBlocked,
            respectRobotsTxtFile,
            transactionalStorage,
            onSkippedRequest,
            requestHandler,
            requestHandlerTimeoutSecs,
            errorHandler,
            failedRequestHandler,
            statusMessageLoggingInterval,
            statusMessageCallback,
            statistics,
            httpClient,

            id,
        } = parsedOptions;

        // All concurrency configuration lives on the `ConcurrencySystem`, so the shortcuts have nowhere to go once
        // one is supplied - and silently dropping a `maxConcurrency` the user asked for is how crawls end up
        // hammering a site.
        if (
            concurrencySystem !== undefined &&
            (minConcurrency !== undefined ||
                maxConcurrency !== undefined ||
                initialConcurrency !== undefined ||
                maxRequestsPerMinute !== undefined)
        ) {
            throw new Error(
                'The `minConcurrency`/`maxConcurrency`/`initialConcurrency`/`maxRequestsPerMinute` shortcuts ' +
                    'cannot be combined with `concurrencySystem` - they configure the default `ConcurrencySystem` ' +
                    'that a supplied one replaces. Pass them to the `ConcurrencySystem` constructor instead.',
            );
        }

        // Create per-crawler service locator if custom services were provided.
        // This wraps every method on the crawler instance so that calls to the global `serviceLocator`
        // (via AsyncLocalStorage) resolve to this scoped instance instead.
        // We also enter the scope for the rest of the constructor body, so that any code below
        // that accesses `serviceLocator` will see the correct (scoped) instance.
        let serviceLocatorScope = { enterScope: () => {}, exitScope: () => {} };

        if (
            storageBackend ||
            logger ||
            (configuration !== undefined && configuration !== serviceLocator.getConfiguration())
        ) {
            // Inherit the ambient locator's already-set services for anything not explicitly
            // provided - e.g. only passing a `logger` must not detach the crawler from a globally
            // configured storage backend.
            const ambientServices = serviceLocator.getServicesIfSet();
            const scopedServiceLocator = new ServiceLocator(
                configuration ?? ambientServices.configuration,
                storageBackend ?? ambientServices.storageBackend,
                logger ?? ambientServices.logger,
            );
            serviceLocatorScope = bindMethodsToServiceLocator(scopedServiceLocator, this);
        }

        this.#identity = BasicCrawler.#claimIdentity(id);

        try {
            serviceLocatorScope.enterScope();
            this.#contextPipelineOptions = {
                contextPipelineBuilder: parsedOptions.contextPipelineBuilder,
                extendContext: parsedOptions.extendContext,
            };

            this.#log = serviceLocator.getLogger().child({ prefix: this.constructor.name });

            // Initialize the Configuration instance to avoid lazy loading in the components
            serviceLocator.getConfiguration();

            if (requestManager !== undefined && (requestList !== undefined || requestQueue !== undefined)) {
                throw new Error(
                    'The `requestManager` option cannot be used in conjunction with `requestList` and/or `requestQueue`',
                );
            }

            const suppliedManager = requestManager ?? requestQueue;

            // Offered before building a pacer of our own: anything that paces takes the floor - through any
            // number of wrappers, since they all forward - so no domain ends up with two clocks.
            const floorTaken =
                sameDomainDelaySecs > 0 &&
                (suppliedManager?.recordPacingSignal({
                    reason: 'minIntervalEverywhere',
                    intervalMs: sameDomainDelaySecs * 1000,
                    // What `sameDomainDelaySecs` has always meant: one clock per site, subdomains included.
                    scope: 'registrableDomain',
                }) ??
                    false);

            const pacerNeeded = sameDomainDelaySecs > 0 && !floorTaken;

            // Built here rather than at first use so it can sit *inside* the tandem below, which is where a
            // loader's transferred requests pass through it.
            const writableManager = pacerNeeded
                ? this.markBuilt(
                      new ThrottlingRequestManager({
                          domains: 'all',
                          minCrawlDelaySecs: sameDomainDelaySecs,
                          throttleBy: 'registrableDomain',
                          // Only an explicit ID, as the creation index would collide with the manager's own generated IDs.
                          id,
                          // A factory, because the default queue is only opened on first use.
                          inner: suppliedManager ?? (() => this.#openOwnedRequestQueue()),
                      }),
                  )
                : suppliedManager;

            if (requestList !== undefined) {
                // The list is read first, while new requests still have somewhere writable to go.
                this.#requestManager = new RequestManagerTandem(
                    requestList,
                    writableManager ?? (() => this.#openOwnedRequestQueue()),
                );
            } else if (writableManager !== undefined) {
                // A RequestQueue is itself a request manager.
                this.#requestManager = writableManager;
            }

            this.httpClient = httpClient ?? new LazyDefaultHttpClient({ logger: this.log });
            this.proxyConfiguration = proxyConfiguration;
            this.#statusMessageLoggingInterval = statusMessageLoggingInterval;
            this.#statusMessageCallback = statusMessageCallback as StatusMessageCallback;
            this.#robotsTxtFileCache = new LruCache({ maxLength: 1000 });

            this.additionalHttpErrorStatusCodes = new Set([...additionalHttpErrorStatusCodes]);
            this.#ignoreHttpErrorStatusCodes = new Set([...ignoreHttpErrorStatusCodes]);

            this.requestHandler = requestHandler ?? this.router;
            this.#failedRequestHandler = failedRequestHandler;
            this.#errorHandler = errorHandler;

            if (requestHandlerTimeoutSecs) {
                this.#requestHandlerTimeoutMillis = requestHandlerTimeoutSecs * 1000;
            } else {
                this.#requestHandlerTimeoutMillis = 60_000;
            }

            this.retryOnBlocked = retryOnBlocked;
            this.#respectRobotsTxtFile = respectRobotsTxtFile;
            // The cast undoes ow's assertion signature, which mangles `boolean | object` unions.
            const transactionalStorageOption = transactionalStorage as
                | boolean
                | Partial<StorageWritePolicy>
                | undefined;
            this.#transactionalStorageEnabled = transactionalStorageOption !== false;
            this.#storageWritePolicy = typeof transactionalStorageOption === 'object' ? transactionalStorageOption : {};
            this.#onSkippedRequest = onSkippedRequest;

            // allow at least 5min for internal timeouts
            this.internalTimeoutMillis =
                serviceLocator.getConfiguration().internalTimeoutMillis ??
                Math.max(this.#requestHandlerTimeoutMillis * 2, 300e3);

            this.#maxRequestRetries = maxRequestRetries;
            this.#maxCrawlDepth = maxCrawlDepth;
            this.#statisticsDep = OwnedOrInjected.resolve<
                IStatistics<StatisticStateExtension>,
                Statistics<StatisticStateExtension>
            >(
                statistics,
                // A crawler-built default tracks the built-in fields only. A non-empty `StatisticStateExtension` can
                // only be satisfied by an injected instance carrying the matching `state`, so this branch does
                // not run in that case - hence the cast.
                () =>
                    this.markBuilt(
                        new Statistics({
                            logMessage: `${this.constructor.name} request statistics:`,
                            log: this.log,
                            // Only an explicit ID, as the creation index would collide with the statistics' own generated IDs.
                            id,
                        }),
                    ) as Statistics<StatisticStateExtension>,
            );

            if (sessionPool && proxyConfiguration) {
                throw new Error(
                    'Both `sessionPool` and `proxyConfiguration` were provided to the crawler, but a supplied pool ' +
                        'ignores `proxyConfiguration`. Configure proxies on the pool instead, ' +
                        'e.g. via `addSession({ proxyInfo })` or a custom `createSessionFunction`.',
                );
            }

            this.#sessionPoolDep = OwnedOrInjected.resolve(sessionPool, () =>
                this.markBuilt(
                    new SessionPool({
                        // Only an explicit ID, as the creation index would collide with the pool's own generated IDs.
                        id,
                        createSessionFunction: async (opts) =>
                            new Session({
                                ...opts?.sessionOptions,
                                proxyInfo: this.proxyConfiguration
                                    ? await this.proxyConfiguration.newProxyInfo(opts?.sessionOptions?.proxyInfo)
                                    : opts?.sessionOptions?.proxyInfo,
                            }),
                    }),
                ),
            );

            this.blockedStatusCodes = new Set(blockedStatusCodesInput ?? BLOCKED_STATUS_CODES);

            const maxSignedInteger = 2 ** 31 - 1;
            if (this.#requestHandlerTimeoutMillis > maxSignedInteger) {
                this.log.warning(
                    `requestHandlerTimeoutMillis ${this.#requestHandlerTimeoutMillis}` +
                        ` does not fit a signed 32-bit integer. Limiting the value to ${maxSignedInteger}`,
                );

                this.#requestHandlerTimeoutMillis = maxSignedInteger;
            }

            this.internalTimeoutMillis = Math.min(this.internalTimeoutMillis, maxSignedInteger);

            this.#maxRequestsPerCrawl = maxRequestsPerCrawl;

            const isMaxPagesExceeded = () =>
                this.#maxRequestsPerCrawl && this.#maxRequestsPerCrawl <= this.#handledRequestsCount;

            // eslint-disable-next-line prefer-const
            let { isFinishedFunction, isTaskReadyFunction } = taskLoopOptions;

            // override even if `isFinishedFunction` provided by user - `keepAlive` has higher priority
            if (keepAlive) {
                isFinishedFunction = async () => false;
            }

            const crawlerOwnedTaskLoopConfiguration: Partial<
                Omit<AutoscaledPoolOptions, 'concurrencySystem' | 'consumer'>
            > = {
                runTaskFunction: async () => {
                    const source = this.requestManager;
                    if (!source) throw new Error('Request provider is not initialized!');

                    const request = await this.#resolveRequest();
                    if (!request) {
                        return;
                    }

                    // Started here, rather than in `handleRequest`, so that a failure during context pipeline
                    // initialization (e.g. a browser page timing out before the request handler ever runs) is
                    // still accounted for by `recordRequestFailure` below - which is a no-op without a
                    // matching `recordRequestStart`.
                    this.statistics.recordRequestStart(request.id || request.uniqueKey);

                    const crawlingContext: PendingCrawlingContext = { request };

                    try {
                        // The transaction spans the whole pipeline call, covering the navigation hooks
                        // and `extendContext` too; `handleRequest` commits it and `handleRequestFailure` rolls it back.
                        await this.runInStorageTransaction(
                            async () =>
                                // Navigation, the navigation hooks and the request handler are timed individually, but the
                                // phases between them are not, so a request could still get stuck indefinitely. This is the
                                // catch-all for that.
                                await this.#withRequestTimeout(crawlingContext, async (finish) =>
                                    this.#basicPipeline.chain(this.contextPipeline).call(
                                        crawlingContext,
                                        (ctx) => this.handleRequest(ctx, source, finish),
                                        (error) => {
                                            finish();
                                            return this.#handleRequestFailure(error, crawlingContext, source);
                                        },
                                    ),
                                ),
                        );
                    } catch (error) {
                        // The internal timeout above fired, or `handleRequestFailure` threw a `SessionError` - both
                        // take the normal error flow. Anything else is fatal.
                        if (error instanceof SessionError || crawlingContext[timeoutExpiredKey]?.()) {
                            const unwrappedError = this.#unwrapError(error);

                            await this.requestFunctionErrorHandler(
                                unwrappedError,
                                crawlingContext as CrawlingContext,
                                this.requestManager!,
                            );
                            if (!this.#errorAbsolvesSession(unwrappedError)) {
                                crawlingContext.session?.markBad();
                            }
                            return;
                        }
                        throw this.#unwrapError(error);
                    }
                },
                isTaskReadyFunction: async () => {
                    if (isMaxPagesExceeded()) {
                        this.#liveRun?.logOnce(
                            'shuttingDown',
                            'Crawler reached the maxRequestsPerCrawl limit of ' +
                                `${this.#maxRequestsPerCrawl} requests and will shut down soon. Requests that are in progress will be allowed to finish.`,
                        );
                        return false;
                    }

                    if (this.#run?.stopRequested) {
                        this.#liveRun?.logOnce(
                            'shuttingDown',
                            'No new requests are allowed because the `stop()` method has been called. ' +
                                'Ongoing requests will be allowed to complete.',
                        );
                        return false;
                    }

                    return isTaskReadyFunction ? await isTaskReadyFunction() : await this.#isTaskReadyFunction();
                },
                isFinishedFunction: async () => {
                    if (isMaxPagesExceeded()) {
                        this.log.info(
                            `Earlier, the crawler reached the maxRequestsPerCrawl limit of ${this.#maxRequestsPerCrawl} requests ` +
                                'and all requests that were in progress at that time have now finished. ' +
                                `In total, the crawler processed ${this.#handledRequestsCount} requests and will shut down.`,
                        );
                        return true;
                    }

                    if (this.#run?.stopRequested) {
                        this.log.info(
                            'The crawler has finished all the remaining ongoing requests and will shut down now.',
                        );
                        return true;
                    }

                    // `maybeFinish()` calls this only once nothing is in flight (`autoscaled-pool.ts`) - the point
                    // where a crawl that cannot progress becomes distinguishable from one that is merely waiting,
                    // and the only place where throwing does not abandon requests mid-processing.
                    const state = await this.requestManager?.checkReadiness();

                    // Under `keepAlive`, outliving a domain that will not let us through is the whole point.
                    if (state?.status === 'stalled' && !keepAlive) {
                        throw new PersistentRateLimitError(`Giving up: ${state.reason}`);
                    }

                    const isFinished = isFinishedFunction
                        ? await isFinishedFunction()
                        : state === undefined || state.status === 'finished';

                    if (isFinished) {
                        const reason = isFinishedFunction
                            ? "Crawler's custom isFinishedFunction() returned true, the crawler will shut down."
                            : 'All requests from the queue have been processed, the crawler will shut down.';
                        this.log.info(reason);
                    }

                    return isFinished;
                },
                log: this.log,
            };

            this.#taskLoopOptions = { ...taskLoopOptions, ...crawlerOwnedTaskLoopConfiguration };

            this.#resolveConcurrencySystem = () =>
                OwnedOrInjected.resolve<IConcurrencySystem, ConcurrencySystem>(concurrencySystem, () =>
                    this.createDefaultConcurrencySystem({
                        minConcurrency,
                        maxConcurrency,
                        maxTasksPerMinute: maxRequestsPerMinute,
                        // Spread conditionally - an explicit `undefined` would clobber a subclass default, see
                        // `HTTP_OPTIMIZED_CONCURRENCY_SYSTEM_OPTIONS`.
                        ...(initialConcurrency !== undefined && { desiredConcurrency: initialConcurrency }),
                        log: this.log,
                    }),
                );
        } catch (error) {
            BasicCrawler.#releaseIdentity(this.#identity);
            throw error;
        } finally {
            serviceLocatorScope.exitScope();
        }

        registerOrderedOwner(this, (crawler) => crawler.#queueOwner());
        registerOrderedOwner(this, (crawler) => crawler.#stateOwner());
    }

    /**
     * Reserves the ID of a new crawler until {@apilink BasicCrawler.destroy|`destroy()`}. An explicit ID must not be
     * in use yet, and a generated one skips the creation indices that explicit IDs already took.
     */
    static #claimIdentity(id: string | undefined): CrawlerIdentity {
        const holder = id === undefined ? undefined : BasicCrawler.#idsInUse.get(id);

        if (holder !== undefined) {
            const otherCrawler = holder.hasExplicitId
                ? 'another crawler instance'
                : 'a crawler created without an `id`, which uses its creation index as its ID';
            const remedy = holder.hasExplicitId ? 'a different `id`' : 'an `id` that is not a plain number';

            throw new Error(
                `Crawler ID "${id}" is already in use by ${otherCrawler}. A crawler keeps its persisted state ` +
                    `under its ID (e.g. the "CRAWLEE_STATE_${id}" record of \`useState()\`), so two crawlers ` +
                    `cannot share one. Pass ${remedy}, or call \`destroy()\` on the other crawler first.`,
            );
        }

        const instanceIndex = BasicCrawler.#instanceCount++;
        let generatedId = instanceIndex;
        while (id === undefined && BasicCrawler.#idsInUse.has(String(generatedId))) {
            generatedId++;
        }

        const identity = { instanceIndex, hasExplicitId: id !== undefined, id: id ?? String(generatedId) };
        BasicCrawler.#idsInUse.set(identity.id, identity);
        return identity;
    }

    /** Frees a crawler's ID, unless a newer crawler has taken it since - after a repeated `destroy()`, say. */
    static #releaseIdentity(identity: CrawlerIdentity) {
        if (BasicCrawler.#idsInUse.get(identity.id) === identity) {
            BasicCrawler.#idsInUse.delete(identity.id);
        }
    }

    /**
     * Builds the crawler-owned default {@apilink ConcurrencySystem} from the resolved
     * `minConcurrency`/`maxConcurrency`/`initialConcurrency`/`maxRequestsPerMinute` shortcuts. Not called when a
     * {@apilink BasicCrawlerOptions.concurrencySystem|`concurrencySystem`} was injected.
     *
     * Subclasses may override this to tune the default system (e.g. {@apilink HttpCrawler} raises the starting
     * concurrency and relaxes the event loop signal) while still honouring the user's shortcuts.
     */
    protected createDefaultConcurrencySystem(options: ConcurrencySystemOptions): ConcurrencySystem {
        return new ConcurrencySystem(options);
    }

    /**
     * Determines if the given HTTP status code is an error status code given
     * the default behaviour and user-set preferences.
     * @param status
     * @returns `true` if the status code is considered an error, `false` otherwise
     */
    protected isErrorStatusCode(status: number): boolean {
        const excludeError = this.#ignoreHttpErrorStatusCodes.has(status);
        const includeError = this.additionalHttpErrorStatusCodes.has(status);

        return (status >= 500 && !excludeError) || includeError;
    }

    /**
     * Builds the basic context pipeline that transforms `{ request }` into a full `CrawlingContext`.
     * This handles base context creation, session resolution, and context helpers.
     */
    #buildBasicContextPipeline(): ContextPipeline<{ request: CrawlingRequest }, CrawlingContext> {
        return ContextPipeline.create<{ request: CrawlingRequest }>()
            .compose(this.#checkRobotsTxt.bind(this))
            .compose(this.#createBaseContext.bind(this))
            .compose(this.#resolveSession.bind(this))
            .compose(this.#createContextHelpers.bind(this));
    }

    async #checkRobotsTxt({ request }: { request: CrawlingRequest }) {
        if (!(await this.#isAllowedBasedOnRobotsTxtFile(request.url))) {
            this.log.warning(
                `Skipping request ${request.url} (${request.id}) because it is disallowed based on robots.txt`,
            );
            throw new ContextPipelineInterruptedError('robotsTxt');
        }

        return {};
    }

    #createBaseContext(context: PendingCrawlingContext, onCleanup: CleanupRegistrar) {
        return {
            id: cryptoRandomObjectId(10),
            log: this.log,
            signal: context.signal ?? new AbortController().signal,
            pushData: this.pushData.bind(this),
            useState: this.useState.bind(this),
            getKeyValueStore: async (identifier?: string | StorageIdentifier) => KeyValueStore.open(identifier),
            registerDeferredCleanup: (cleanup: () => Promise<unknown>) => {
                onCleanup(async () => {
                    try {
                        await cleanup();
                    } catch (error) {
                        this.log.debug('Error in deferred cleanup', { error });
                    }
                });
            },
            afterStorageCommit: (callback: (error?: Error) => Awaitable<void>) => {
                const transaction = currentStorageTransaction();

                if (transaction === undefined) {
                    throw new Error(
                        'afterStorageCommit() needs an active storage transaction, and there is none. ' +
                            "With `transactionalStorage: false` the request's writes are applied as they are " +
                            'made, so they throw at the call site instead of at commit time.',
                    );
                }

                transaction.afterCommit(callback);
            },
            extendTimeout: (secs: number) => {
                const extraMillis = secs * 1000;

                // the current `addTimeoutToPromise` window (the request handler, or a navigation hook) and the enclosing
                // ones, including the internal timeout around the whole request...
                extendTimeout(extraMillis);
                // ...and, when called from within the navigation phase, its shared window, so extending a hook
                // extends the whole navigation budget rather than just that hook's step.
                if (context[navigationDeadlineKey] !== undefined) {
                    context[navigationDeadlineKey] += extraMillis;
                }

                // Extension failure must not fail the request that asked for more time.
                this.requestManager?.extendRequestProcessingTime?.(context.request, secs)?.catch((error) => {
                    this.log.debug('Extending the request processing time failed', { url: context.request.url, error });
                });
            },
            skipRequest: (message?: string): never => {
                this.log.debug(
                    `Skipping request ${context.request.url} (${context.request.id})${message ? `: ${message}` : ''}`,
                );
                throw new ContextPipelineInterruptedError('manual', message);
            },
        };
    }

    /**
     * Fetches the next request and rebuilds it as a {@apilink CrawlingRequest}. A copy rather than the manager's
     * instance: managers key on `uniqueKey`/`id`, and it is this copy that flows back into `reclaimRequest` /
     * `markRequestAsHandled`, so nothing observes the difference.
     */
    async #resolveRequest(): Promise<CrawlingRequest | null> {
        const fetched = await this.#withDeadline(
            (signal) => this.#fetchNextRequest(signal),
            `Fetching next request timed out after ${this.internalTimeoutMillis / 1e3} seconds.`,
        );

        if (!fetched) {
            return null;
        }

        const request = CrawlingRequest.fromSchema(fetched);
        // Reset loadedUrl so an old one is not carried over to retries.
        request.loadedUrl = undefined;

        return request;
    }

    async #resolveSession({ request }: { request: CrawlingRequest }) {
        const session = await this.#withDeadline(
            async () => {
                const existingSession = await this.sessionPool.getSession(request.sessionId);

                if (!existingSession) {
                    throw new MissingSessionError(request.sessionId);
                }

                return existingSession;
            },
            `Fetching session timed out after ${this.internalTimeoutMillis / 1e3} seconds.`,
        );

        return { session, proxyInfo: session?.proxyInfo };
    }

    async #createContextHelpers(context: { request: CrawlingRequest; session: ISession; signal: AbortSignal }) {
        const { request, session } = context;
        const addRequests: CrawlingContext['addRequests'] = async (requests, options = {}) => {
            const newCrawlDepth = request!.crawlDepth + 1;
            const requestsGenerator = this.addCrawlDepthRequestGenerator(requests, newCrawlDepth);

            return await this.addRequests(requestsGenerator, options);
        };

        const sendRequest = createSendRequest(this.httpClient, request!, session, () => context.signal);

        return { addRequests, sendRequest };
    }

    #buildFinalContextPipeline(): ContextPipeline<CrawlingContext, ExtendedContext> {
        const subclassPipeline = (this.#contextPipelineOptions.contextPipelineBuilder?.() ??
            ContextPipeline.create<CrawlingContext>()) as ContextPipeline<CrawlingContext, Context>;

        // `extendContext` runs *before* the subclass navigation pipeline (which includes the
        // pre/post-navigation hooks). This makes the extension visible to those hooks and to the
        // request handler alike. The trade-off is that `extendContext` cannot access
        // navigation-dependent context members (e.g. `page`, `response`, `$`, `body`), as those
        // don't exist yet at this point in the pipeline.
        // The `extendContext` output (`ContextExtension`) is carried through the subclass pipeline at
        // runtime (the pipeline copies each middleware's returned members onto the shared context), but
        // TypeScript cannot express that `Context` transitively includes `ContextExtension` here. The
        // casts below are sound because `buildFinalContextPipeline` is declared to return the fully
        // resolved `ExtendedContext` (= `Context & ContextExtension`).
        const { extendContext } = this.#contextPipelineOptions;
        let contextPipeline: ContextPipeline<CrawlingContext, Context>;
        if (extendContext !== undefined) {
            contextPipeline = ContextPipeline.create<CrawlingContext>()
                .compose(extendContext)
                .chain(
                    subclassPipeline as unknown as ContextPipeline<
                        CrawlingContext & ContextExtension,
                        CrawlingContext & ContextExtension
                    >,
                ) as unknown as ContextPipeline<CrawlingContext, Context>;
        } else {
            contextPipeline = subclassPipeline;
        }

        contextPipeline = contextPipeline.compose(async (context) => {
            const { request } = context;
            if (request && !this.#requestMatchesEnqueueStrategy(request)) {
                // eslint-disable-next-line dot-notation
                const message = `Skipping request ${request.id} (starting url: ${request.url} -> loaded url: ${request.loadedUrl}) because it does not match the enqueue strategy (${request['enqueueStrategy']}).`;
                this.log.debug(message);
                throw new ContextPipelineInterruptedError('redirect');
            }
            return context;
        });

        return contextPipeline as ContextPipeline<CrawlingContext, ExtendedContext>;
    }

    /**
     * Checks if the given error is a proxy error by comparing its message to a list of known proxy error messages.
     * Used for retrying requests that failed due to proxy errors.
     *
     * @param error The error to check.
     */
    protected isProxyError(error: Error): boolean {
        return ROTATE_PROXY_ERRORS.some((x: string) => this.getMessageFromError(error).includes(x));
    }

    /**
     * Sets the status message for the current crawler run.
     *
     * This method is periodically called by the crawler, every `statusMessageLoggingInterval` seconds.
     *
     * The message is logged and broadcast via the {@apilink EventType.STATUS_MESSAGE|`statusMessage`}
     * event. Integrations such as the Apify SDK subscribe to that event and forward the message to
     * their status-reporting backend (e.g. the Apify platform).
     */
    setStatusMessage(message: string, options: SetStatusMessageOptions = {}) {
        const data =
            options.isStatusMessageTerminal != null ? { terminal: options.isStatusMessageTerminal } : undefined;
        // Each allowed level has its own method on the logger, so this goes through them rather than through
        // `logWithLevel`, which is abstract and therefore cannot be instrumented.
        this.log[
            ({ DEBUG: 'debug', INFO: 'info', WARNING: 'warning', ERROR: 'error' } as const)[options.level ?? 'DEBUG']
        ](message, data);

        // Broadcast the status message through the event system. Consumers (e.g. the Apify SDK) can
        // subscribe to `EventType.STATUS_MESSAGE` and propagate it to their status-reporting backend.
        // Setting the status message is not a storage concern, so we intentionally don't route it
        // through the storage client anymore.
        serviceLocator.getEventManager().emit(EventType.STATUS_MESSAGE, {
            crawlerId: this.#identity.id,
            message,
            isStatusMessageTerminal: options.isStatusMessageTerminal,
            level: options.level,
        } satisfies EventStatusMessageData);
    }

    #getPeriodicLogger() {
        let previousState = { ...this.statistics.state };

        const getOperationMode = (): { mode: 'ERROR' | 'REGULAR'; failedDelta: number } => {
            const { requestsFailed } = this.statistics.state;
            const { requestsFailed: previousRequestsFailed } = previousState;

            previousState = { ...this.statistics.state };

            const failedDelta = requestsFailed - previousRequestsFailed;

            if (failedDelta > 0) {
                return { mode: 'ERROR', failedDelta };
            }

            return { mode: 'REGULAR', failedDelta: 0 };
        };

        const log = async () => {
            const { mode: operationMode, failedDelta } = getOperationMode();
            let message: string;

            if (operationMode === 'ERROR') {
                message = `Experiencing problems, ${failedDelta} failed requests in the past ${this.#statusMessageLoggingInterval} seconds.`;
            } else {
                const total = await this.requestManager?.getTotalCount();
                message = `Crawled ${this.statistics.state.requestsSucceeded}${total ? `/${total}` : ''} pages, ${
                    this.statistics.state.requestsFailed
                } failed requests, desired concurrency ${this.concurrencySystem?.desiredConcurrency ?? 0}.`;
            }

            if (this.#statusMessageCallback) {
                await this.#statusMessageCallback({
                    crawler: this as any,
                    state: this.statistics.state,
                    previousState,
                    message,
                });
                return;
            }

            this.setStatusMessage(message);
        };

        const interval = setInterval(log, this.#statusMessageLoggingInterval * 1e3);
        return { log, stop: () => clearInterval(interval) };
    }

    /**
     * Runs the crawler. Returns a promise that resolves once every request has been processed and the crawler's
     * finished-check ({@apilink BasicCrawlerOptions.taskLoopOptions|`taskLoopOptions.isFinishedFunction`}, or the
     * default "the request manager is empty") reports that the crawl is over.
     *
     * We can use the `requests` parameter to enqueue the initial requests — it is a shortcut for
     * running {@apilink BasicCrawler.addRequests|`crawler.addRequests()`} before {@apilink BasicCrawler.run|`crawler.run()`}.
     *
     * Calling `run()` again on the same instance keeps crawling the same request manager - requests the previous
     * run handled (a failed one counts as handled) are not processed again. Purge the queue or open a fresh one
     * if that is what you want.
     *
     * @param [requests] The requests to add.
     * @param [options] Options for adding the initial requests.
     */
    async run(requests?: TypedRequestsLike<Routes>, options?: CrawlerRunOptions): Promise<FinalStatistics> {
        // A crawl is the top level of its own transaction and timeout scope, not a participant in the caller's.
        return withDirectStorageAccess(async () =>
            timeoutStorage.exit(async () => {
                if (this.running) {
                    throw new Error(
                        'This crawler instance is already running, you can add more requests to it via `crawler.addRequests()`.',
                    );
                }
                // An owned governor is rebuilt for every run, so it always starts from a clean slate — stale
                // resource snapshots or a previous run's scaled desired concurrency would otherwise distort this
                // run's scaling. An injected one is long-lived and its lifecycle belongs to the caller.
                this.#concurrencySystem = this.#resolveConcurrencySystem();
                const run = new CrawlerRun({
                    log: this.log,
                    concurrencySystem: this.#concurrencySystem.value,
                    taskLoopOptions: this.#taskLoopOptions,
                    consumer: this.#identity,
                });

                this.#run = run;

                try {
                    if (this.#hasFinishedBefore) {
                        // A supplied statistics instance keeps whatever state it was handed - only wipe a default we built.
                        await this.#statisticsDep.ifOwned(async (stats) => {
                            stats.reset();
                            await stats.resetStore();
                        });
                        // A session pool the crawler built follows the same blank-slate rule as its statistics.
                        await this.#sessionPoolDep.ifOwned(async (pool) => {
                            pool.reset();
                            await pool.resetStore();
                        });
                    }

                    await purgeDefaultStorages({
                        onlyPurgeOnce: true,
                        storageBackend: serviceLocator.getStorageBackend(),
                        configuration: serviceLocator.getConfiguration(),
                    });

                    if (requests) {
                        await this.addRequests(requests, options);
                    }

                    // An injected governor is the caller's to run; an owned one is started here and stopped again
                    // below if the startup fails. Either way the task loop rejects one that is not running.
                    await this.#concurrencySystem.ifOwned((system) => system.start());
                    await this.init();
                    await this.statistics.startCapturing();
                } catch (error) {
                    // Clean up here before propagating, otherwise a failed startup would leave the process hanging.
                    await this.teardown().catch((teardownError) => {
                        this.log.exception(
                            teardownError as Error,
                            'Cleaning up after a failed crawler startup failed.',
                        );
                    });

                    // The run never began, so let the instance be run again instead of leaving it wedged as `running`.
                    await run.finish();
                    await this.#concurrencySystem.ifOwned((system) => system.stop());
                    throw error;
                }

                const periodicLogger = this.#getPeriodicLogger();
                this.setStatusMessage('Starting the crawler.', { level: 'INFO' });

                const sigintHandler = async () => {
                    this.log.warning(
                        'Pausing... Press CTRL+C again to force exit. To resume, do: CRAWLEE_PURGE_ON_START=0 npm start',
                    );
                    await this.#pauseOnMigration();
                    await run.abort();
                };

                // Attach a listener to handle migration and aborting events gracefully.
                const boundPauseOnMigration = this.#pauseOnMigration.bind(this);
                process.once('SIGINT', sigintHandler);
                const eventManager = serviceLocator.getEventManager();
                eventManager.on(EventType.MIGRATING, boundPauseOnMigration);
                eventManager.on(EventType.ABORTING, boundPauseOnMigration);

                let stats = {} as FinalStatistics;

                try {
                    await run.dispatchRequests();
                } finally {
                    await this.statistics.stopCapturing();
                    await this.teardown();

                    process.off('SIGINT', sigintHandler);
                    eventManager.off(EventType.MIGRATING, boundPauseOnMigration);
                    eventManager.off(EventType.ABORTING, boundPauseOnMigration);

                    const finalStats = this.statistics.calculate();
                    stats = {
                        requestsSucceeded: this.statistics.state.requestsSucceeded,
                        requestsFailed: this.statistics.state.requestsFailed,
                        retryHistogram: this.statistics.requestRetryHistogram,
                        ...finalStats,
                    };
                    this.log.info('Final request statistics:', stats as unknown as Record<string, unknown>);

                    // A crawl that did nothing while the manager holds only handled requests is a mistake whoever
                    // handled them - this run, another crawler on the same queue, or a previous process. Starting
                    // against handled requests is not: that is what resuming a crawl looks like.
                    if (stats.requestsSucceeded + stats.requestsFailed === 0) {
                        // Never let the diagnostic itself break the run.
                        const alreadyHandled = (await this.requestManager?.getHandledCount().catch(() => 0)) ?? 0;

                        if (alreadyHandled > 0) {
                            this.log.warningOnce(
                                'This crawl processed no requests - the request manager holds ' +
                                    `${alreadyHandled} request${alreadyHandled === 1 ? '' : 's'}, all of them ` +
                                    'already handled, and a failed request counts as handled too. Nothing ' +
                                    'empties a queue between runs, so to crawl them again, purge it ' +
                                    '(`await queue.purge()`) or use a fresh one (e.g. ' +
                                    '`RequestQueue.open({ alias: "second-run" })`) with a freshly created ' +
                                    'crawler instance.',
                            );
                        }
                    }

                    if (this.statistics.errorTracker.total !== 0) {
                        const prettify = ([count, info]: [number, string[]]) =>
                            `${count}x: ${info.at(-1)!.trim()} (${info[0]})`;

                        this.log.info(`Error analysis:`, {
                            totalErrors: this.statistics.errorTracker.total,
                            uniqueErrors: this.statistics.errorTracker.getUniqueErrorCount(),
                            mostCommonErrors: this.statistics.errorTracker.getMostPopularErrors(3).map(prettify),
                        });
                    }

                    const client = serviceLocator.getStorageBackend();

                    if (client.teardown) {
                        let finished = false;
                        setTimeout(() => {
                            if (!finished) {
                                this.log.info('Waiting for the storage to write its state to file system.');
                            }
                        }, 1000);
                        await client.teardown();
                        finished = true;
                    }

                    periodicLogger.stop();
                    this.setStatusMessage(
                        `Finished! Total ${this.statistics.state.requestsSucceeded + this.statistics.state.requestsFailed} requests: ${
                            this.statistics.state.requestsSucceeded
                        } succeeded, ${this.statistics.state.requestsFailed} failed.`,
                        { isStatusMessageTerminal: true, level: 'INFO' },
                    );

                    await run.finish();
                    await this.#concurrencySystem.ifOwned((system) => system.stop());
                    this.#hasFinishedBefore = true;
                }

                return stats;
            }),
        );
    }

    /**
     * Gracefully stops the current run of the crawler.
     *
     * All the tasks active at the time of calling this method will be allowed to finish.
     *
     * To stop the crawler immediately, use {@apilink BasicCrawler.teardown|`crawler.teardown()`} instead.
     */
    stop(reason = 'The crawler has been gracefully stopped.'): void {
        const run = this.#liveRun;

        if (run === undefined) {
            this.log.warning('Cannot stop a crawler that is not running.');
            return;
        }

        run.stop(reason);
    }

    /**
     * Stops dispatching new requests, letting the in-progress ones finish. Resolves once they have settled, or rejects
     * after `timeoutSecs` if they take too long. Unlike {@apilink BasicCrawler.stop|`stop()`}, this does not end the
     * run — {@apilink BasicCrawler.run|`run()`} stays pending until {@apilink BasicCrawler.resume|`resume()`}.
     *
     * > *NOTE:* The {@apilink BasicCrawler.concurrencySystem|concurrency system} keeps monitoring and autoscaling
     * throughout, since a shared one may still be serving other crawlers.
     */
    async pause(timeoutSecs?: number): Promise<void> {
        const run = this.#dispatchingRun;

        if (run === undefined) {
            this.log.warning('Cannot pause a crawler that is not running.');
            return;
        }

        await run.pause(timeoutSecs);
    }

    /**
     * Resumes a run suspended with {@apilink BasicCrawler.pause|`pause()`}, letting the crawler dispatch requests
     * again. A no-op on a crawler that is not paused.
     */
    resume(): void {
        const run = this.#dispatchingRun;

        if (run === undefined) {
            this.log.warning('Cannot resume a crawler that is not running.');
            return;
        }

        run.resume();
    }

    /**
     * Returns the crawler's {@apilink IRequestManager|request manager}, opening the default {@apilink RequestQueue}
     * if none has been configured or opened yet.
     */
    async getRequestManager(): Promise<IRequestManager> {
        if (!this.#requestManager) {
            this.#requestManager = await this.#openOwnedRequestQueue();
        }

        // Apply the processing-time hint here (an async lifecycle point) rather than in the constructor,
        // now that `setExpectedRequestProcessingTime` is async. The hint is raise-only and idempotent,
        // but guard so we do not re-issue it on every call.
        if (!this.#requestManagerTimeoutsApplied) {
            this.#requestManagerTimeoutsApplied = true;
            await this.#applyRequestManagerTimeouts(this.#requestManager);
        }

        return this.#requestManager;
    }

    /**
     * @deprecated Use {@apilink BasicCrawler.getRequestManager|`getRequestManager()`} instead. This returns the
     * crawler's request manager, which is no longer guaranteed to be a {@apilink RequestQueue}.
     */
    async getRequestQueue(): Promise<IRequestManager> {
        return this.getRequestManager();
    }

    /**
     * Opens the default {@apilink RequestQueue} — the crawler's own, read from when the caller supplied nothing.
     *
     * The first crawler instance uses the default queue, subsequent ones get their own via a unique alias. A crawler
     * with an `id` reopens the queue recorded for that `id`, wherever its creation order puts it now.
     */
    async #openOwnedRequestQueue(): Promise<RequestQueue> {
        const { id, hasExplicitId, instanceIndex } = this.#identity;
        const owner = this.#queueOwner();
        const ownAlias = `__default_${id}__`;

        const alias = await claimOrderedName(owner, (owners) =>
            hasExplicitId
                ? (Object.keys(owners).find((key) => owners[key] === owner) ??
                  (instanceIndex === 0 && owners[DEFAULT_STORAGE_ALIAS] === undefined
                      ? DEFAULT_STORAGE_ALIAS
                      : ownAlias))
                : instanceIndex === 0
                  ? DEFAULT_STORAGE_ALIAS
                  : ownAlias,
        );

        return RequestQueue.open({ alias }, { configuration: serviceLocator.getConfiguration() });
    }

    /** How the crawler is described as the owner of what it persists - see {@apilink claimOrderedName}. */
    #describe(): string {
        if (this.#identity.hasExplicitId) {
            return `crawler '${this.#identity.id}'`;
        }

        const routes = (this.requestHandler as Partial<RouterHandler>).getLabels?.() ?? [];
        return `${this.constructor.name} without an id with routes [${routes.join(', ')}]`;
    }

    #queueOwner(): string {
        return `request queue of ${this.#describe()}`;
    }

    #stateOwner(): string {
        return `useState() state of ${this.#describe()}`;
    }

    /**
     * Marks a component the crawler builds as its own, so that the component's records are claimed for the crawler.
     * @internal
     */
    protected markBuilt<T extends object>(component: T): T {
        return markBuiltBy(component, () => this.#describe());
    }

    /**
     * Tells a request manager how long we expect to hold a fetched request, so that one backed by a
     * locking storage backend keeps it reserved for slightly longer than the request handler timeout
     * (with some padding for overhead), but never for less than a minute. This prevents a long-running
     * request from being handed out a second time while it is still being processed — and it works
     * regardless of whether the manager is a plain {@apilink RequestQueue} or a `RequestManagerTandem`.
     */
    async #applyRequestManagerTimeouts(requestManager: IRequestManager): Promise<void> {
        // A router route may hold a request for longer than the crawler's own timeout, and we cannot know
        // which routes a run will hit, so reserve for the longest one any route asked for. The hint is
        // raise-only, so erring high here is safe.
        const maxRouteTimeoutSecs = (this.requestHandler as Partial<RouterHandler>).getMaxTimeoutSecs?.() ?? 0;
        const handlerTimeoutSecs = Math.max(this.#requestHandlerTimeoutMillis / 1000, maxRouteTimeoutSecs);

        await requestManager.setExpectedRequestProcessingTime?.(Math.max(handlerTimeoutSecs + 5, 60));
    }

    /**
     * Validates a request source's `userData` against the {@apilink RouteSchemas|Standard Schema} registered
     * for its label on the crawler's schema-router (if any), throwing a {@apilink RequestValidationError} on
     * mismatch. A no-op when the user's request handler is not a schema-router, or no schema is registered for
     * the request's label. Applied by the crawler on the add paths it owns — `crawler.addRequests`,
     * `crawler.run`, `context.addRequests` and `context.enqueueLinks`.
     */
    async #validateRequestUserData(source: Source | string): Promise<void> {
        if (typeof source === 'string') {
            return;
        }

        const getSchema = (this.requestHandler as Partial<RouterHandler>).getSchema;

        if (typeof getSchema !== 'function') {
            return;
        }

        // Resolve the label the request will be routed by, with the same precedence as the `Request` constructor:
        // the top-level `label` of a `RequestOptions` (or the `Request.label` getter), else `userData.label`, which
        // is also where the `label` option of `addRequests` and `enqueueLinks` puts it.
        const target = source as { label?: string; userData?: Dictionary };
        const label: string | undefined = target.label ?? target.userData?.label;
        const schema = getSchema(label);

        if (!schema) {
            return;
        }

        // Store the parsed value rather than the raw input, so the queue holds the same coerced `userData` the
        // handler will see. Assigning through a `Request` instance's setter keeps its internal `__crawlee` meta.
        target.userData = await validateUserData(label!, schema, target.userData ?? {});
    }

    async useState<State extends Dictionary = Dictionary>(defaultValue = {} as State): Promise<State> {
        const kvs = await KeyValueStore.open(null, { configuration: serviceLocator.getConfiguration() });

        const stateKey = `${BasicCrawler.#CRAWLEE_STATE_KEY}_${this.#identity.id}`;

        if (!this.#identity.hasExplicitId) {
            this.#stateClaim ??= claimOrderedName(this.#stateOwner(), stateKey);
            await this.#stateClaim;
        }

        return kvs.getAutoSavedValue<State>(stateKey, defaultValue);
    }

    async #getPendingRequestCountApproximation(): Promise<number> {
        return (await this.requestManager?.getPendingCount()) ?? 0;
    }

    async #calculateEnqueuedRequestLimit(explicitLimit?: number): Promise<number | undefined> {
        if (this.#maxRequestsPerCrawl === undefined) {
            return explicitLimit;
        }

        const limit = Math.max(
            0,
            this.#maxRequestsPerCrawl -
                this.#handledRequestsCount -
                (await this.#getPendingRequestCountApproximation()),
        );

        return Math.min(limit, explicitLimit ?? Infinity);
    }

    async #handleSkippedRequest(options: Parameters<SkippedRequestCallback>[0]): Promise<void> {
        // A skipped request is a *successful* outcome, but the interrupt still unwinds through the
        // transaction scope, which rolls back - so the skip bookkeeping must write directly.
        await withDirectStorageAccess(async () => {
            // Enqueueing happens outside a run too - `addRequests()` before the first `run()` - so these dedupe
            // against the logger for the crawler's lifetime rather than per run.
            if (options.reason === 'limit') {
                this.log.info(
                    'The number of requests enqueued by the crawler reached the maxRequestsPerCrawl limit of ' +
                        `${this.#maxRequestsPerCrawl} requests and no further requests will be added.`,
                    undefined,
                    { once: true },
                );
            }

            if (options.reason === 'depth') {
                this.log.info(
                    `The crawler reached the maxCrawlDepth limit of ${this.#maxCrawlDepth} and no further requests will be enqueued.`,
                    undefined,
                    { once: true },
                );
            }

            await this.#onSkippedRequest?.(options);
        });
    }

    /**
     * Adds requests to the queue in batches. By default, it will resolve after the initial batch is added, and continue
     * adding the rest in background. You can configure the batch size via `batchSize` option and the sleep time in between
     * the batches via `waitBetweenBatchesMillis`. If you want to wait for all batches to be added to the queue, you can use
     * the `waitForAllRequestsToBeAdded` promise you get in the response object.
     *
     * Optionally, the requests can be filtered using `include`/`exclude` glob or regexp patterns and an
     * enqueue `strategy` (both AND-ed together, same as {@apilink CrawlingContext.enqueueLinks|`enqueueLinks`}),
     * relative to `baseUrl`. Unlike `enqueueLinks`, there is no implicit "current page" to anchor the strategy
     * to, so `strategy` defaults to {@apilink EnqueueStrategy.All|`all`} here.
     *
     * This is an alias for calling `addRequestsBatched()` on the implicit `RequestQueue` for this crawler instance.
     *
     * @param requests The requests to add
     * @param options Options for the request queue
     */
    async addRequests(
        requests: ReadonlyDeep<TypedRequestsLike<Routes>>,
        options: CrawlerAddRequestsOptions = {},
    ): Promise<CrawlerAddRequestsResult> {
        await this.getRequestManager();

        if (!isIterable(requests) && !isAsyncIterable(requests)) {
            throw new Error(`Expected an iterable or async iterable, got ${getObjectType(requests)}`);
        }

        parseArgument(options, addRequestsOptionsSchema, 'EnqueueUrlsOptions');

        // `label`/`userData` apply to every request this call produces, so a single upfront validation
        // against the label's schema covers them all and fails the whole call fast, rather than failing
        // lazily once the generator below is drained. Skipped when neither is set - each item still gets
        // its own per-item validation below, and validating an absent label/userData here would spuriously
        // check them against a registered default-route schema.
        if (options.label !== undefined || options.userData !== undefined) {
            await this.#validateRequestUserData({ label: options.label, userData: options.userData });
        }

        const requestLimit = await this.#calculateEnqueuedRequestLimit(options.limit);

        const strategy = options.strategy ?? EnqueueStrategy.All;
        const urlExcludePatternObjects = options.exclude?.length ? constructUrlPatternObjects(options.exclude) : [];
        const urlPatternObjects = options.include?.length ? constructUrlPatternObjects(options.include) : [];
        // The strategy always applies, even when `include` patterns are provided - the two are AND-ed together
        // (a URL must match an `include` pattern *and* satisfy the strategy). This mirrors crawlee-python.
        const strategyBaseUrl = options.baseUrl ? new URL(options.baseUrl) : undefined;

        const isAllowedBasedOnRobotsTxtFile = this.#isAllowedBasedOnRobotsTxtFile.bind(this);
        const maxCrawlDepth = this.#maxCrawlDepth;
        const validateRequestUserData = this.#validateRequestUserData.bind(this);

        const allSkipped: { source: string | Source; reason: SkippedRequestReason }[] = [];
        // A skipped source (which can carry arbitrary userData) is only retained if something reads it -
        // otherwise the URL alone is enough to build the callback argument and to log with.
        const hasSkippedRequestCallback =
            this.#onSkippedRequest !== undefined || options.onSkippedRequest !== undefined;
        const keepSkippedSource = (source: Source) => (hasSkippedRequestCallback ? source : source.url!);

        const reportSkippedRequests = async () => {
            const skippedRequests = allSkipped.splice(0);
            if (skippedRequests.length === 0) {
                return;
            }

            const skippedRobotsUrls = skippedRequests
                .filter((s) => s.reason === 'robotsTxt')
                .map(({ source }) => (typeof source === 'string' ? source : source.url!));
            if (skippedRobotsUrls.length > 0) {
                this.log.warning(
                    `Some requests were skipped because they were disallowed based on the robots.txt file`,
                    { skipped: skippedRobotsUrls },
                );
            }

            // Only log the limit message when an explicit `limit` was passed (not the internal
            // `maxRequestsPerCrawl`-derived one), and only once per call.
            if (options.limit !== undefined && skippedRequests.some((s) => s.reason === 'limit')) {
                this.log.info(
                    requestLimit === options.limit
                        ? `Skipping requests in this call due to the enqueueLinks limit of ${options.limit}.`
                        : `Skipping requests in this call due to the remaining maxRequestsPerCrawl budget of ${requestLimit}, which is lower than the enqueueLinks limit of ${options.limit}.`,
                );
            }

            await Promise.all(
                skippedRequests.map(async ({ source, reason }) => {
                    const args = createSkippedRequestArgs(source, reason);
                    await this.#handleSkippedRequest(args);
                    await options.onSkippedRequest?.(args);
                }),
            );
        };

        const log = this.log;
        let schemeWarned = false;

        async function* filteredRequests() {
            for await (const request of requests) {
                const [requestOptions] = createRequestOptions(
                    [typeof request === 'string' ? request : (request as Record<string, unknown>)],
                    { ...options, strategy },
                );

                if (!requestOptions) {
                    continue; // invalid URL, silently dropped (matches `createRequestOptions`'s own filtering)
                }

                // Links with a non-http(s) scheme (`mailto:`, `javascript:`, ...) are dropped before any other filter
                // and never reported to `onSkippedRequest`, warning once per call. Without a `baseUrl`, the `Request`
                // constructor rejects them instead.
                if (strategyBaseUrl && !isAllowedUrlScheme(requestOptions.url)) {
                    if (!schemeWarned) {
                        log.warning(`Skipping enqueue URL '${requestOptions.url}': ${UNSUPPORTED_SCHEME_MESSAGE}.`);
                        schemeWarned = true;
                    }
                    continue;
                }

                if (maxCrawlDepth !== undefined && requestOptions.crawlDepth! > maxCrawlDepth) {
                    allSkipped.push({ source: keepSkippedSource(requestOptions), reason: 'depth' });
                    continue;
                }

                const onSkippedByFilter = (opts: RequestOptions) =>
                    allSkipped.push({ source: keepSkippedSource(opts), reason: 'filters' });

                // Filter by user patterns first (with exclude)...
                let filtered = filterRequestOptionsByPatterns(
                    [requestOptions],
                    urlPatternObjects.length > 0 ? urlPatternObjects : undefined,
                    urlExcludePatternObjects,
                    strategy,
                    onSkippedByFilter,
                );
                // ...then filter by the enqueue strategy (making this an AND check)
                if (strategyBaseUrl) {
                    filtered = filtered.filter((opts) => {
                        const { allowed } = filterUrl(opts.url, strategyBaseUrl, strategy);
                        if (!allowed) onSkippedByFilter(opts);
                        return allowed;
                    });
                }

                if (filtered.length === 0) {
                    continue;
                }

                let [finalOptions] = filtered;

                // After the filters, because the check may fetch the robots.txt of the request's origin.
                if (!(await isAllowedBasedOnRobotsTxtFile(finalOptions.url))) {
                    allSkipped.push({ source: keepSkippedSource(finalOptions), reason: 'robotsTxt' });
                    continue;
                }

                if (options.transformRequestFunction) {
                    const transformed = applyRequestTransform([finalOptions], options.transformRequestFunction, (r) =>
                        allSkipped.push({ source: keepSkippedSource(r), reason: 'transform' }),
                    );

                    if (transformed.length === 0) {
                        continue;
                    }

                    [finalOptions] = transformed;
                }

                await validateRequestUserData(finalOptions);
                yield new Request(finalOptions);
            }
        }

        const result = await this.requestManager!.addRequestsBatched(filteredRequests(), {
            forefront: options.forefront,
            waitForAllRequestsToBeAdded: options.waitForAllRequestsToBeAdded || requestLimit !== undefined,
            batchSize: options.batchSize,
            waitBetweenBatchesMillis: options.waitBetweenBatchesMillis,
            maxNewRequests: requestLimit,
        });

        // Report requests skipped due to the maxNewRequests budget (i.e. maxRequestsPerCrawl limit, or an
        // explicit `limit` option)
        for (const request of result.requestsOverLimit ?? []) {
            allSkipped.push({ source: request, reason: 'limit' });
        }

        await reportSkippedRequests();

        const waitForAllRequestsToBeAdded = result.waitForAllRequestsToBeAdded.then(async (addedRequests) => {
            await reportSkippedRequests();
            return addedRequests;
        });
        // Keep callback failures observable to callers that await this promise without emitting an unhandled rejection
        // when callers intentionally leave background additions running, matching `drainRequestBatches` behavior.
        // Background failures are already logged by `drainRequestBatches`.
        void waitForAllRequestsToBeAdded.catch(() => {});

        return { ...result, waitForAllRequestsToBeAdded };
    }

    /**
     * Pushes data to the specified {@apilink Dataset}, or the default crawler {@apilink Dataset} by calling {@apilink Dataset.pushData}.
     */
    async pushData(
        data: Parameters<Dataset['pushData']>[0],
        datasetIdentifier?: string | StorageIdentifier,
    ): Promise<void> {
        tryCancel();
        const dataset = await this.getDataset(datasetIdentifier);
        return dataset.pushData(data);
    }

    /**
     * Retrieves the specified {@apilink Dataset}, or the default crawler {@apilink Dataset}.
     */
    async getDataset(identifier?: string | StorageIdentifier): Promise<Dataset> {
        return Dataset.open(identifier, {
            configuration: serviceLocator.getConfiguration(),
        });
    }

    /**
     * Retrieves data from the default crawler {@apilink Dataset} by calling {@apilink Dataset.getData}.
     */
    async getData(...args: Parameters<Dataset['getData']>): ReturnType<Dataset['getData']> {
        const dataset = await this.getDataset();
        return dataset.getData(...args);
    }

    /**
     * Retrieves all the data from the default crawler {@apilink Dataset} and exports them to the specified format.
     * Supported formats are currently 'json' and 'csv', and will be inferred from the `path` automatically.
     */
    async exportData<Data>(path: string, format?: 'json' | 'csv', options?: DatasetExportOptions): Promise<Data[]> {
        const supportedFormats = ['json', 'csv'];

        const formatMatch = /\.(json|csv)$/i.exec(path);
        if (!format && formatMatch) {
            format = formatMatch[1].toLowerCase() as 'json' | 'csv';
        }

        if (!format) {
            throw new Error(
                `Failed to infer format from the path: '${path}'. Supported formats: ${supportedFormats.join(', ')}`,
            );
        }

        if (!supportedFormats.includes(format)) {
            throw new Error(`Unsupported format: '${format}'. Use one of ${supportedFormats.join(', ')}`);
        }

        const dataset = await this.getDataset();
        const items = await dataset.export(options);

        if (format === 'csv') {
            let value: string;
            if (items.length === 0) {
                value = '';
            } else {
                const keys = options?.collectAllKeys
                    ? Array.from(new Set(items.flatMap(Object.keys)))
                    : Object.keys(items[0]);

                const { stringify } = await import('csv-stringify/sync');

                value = stringify([
                    keys,
                    ...items.map((item) => {
                        return keys.map((k) => item[k]);
                    }),
                ]);
            }

            await mkdir(dirname(path), { recursive: true });
            await writeFile(path, value);
            this.log.info(`Export to ${path} finished!`);
        }

        if (format === 'json') {
            await mkdir(dirname(path), { recursive: true });
            await writeFile(path, `${JSON.stringify(items, null, 4)}\n`);
            this.log.info(`Export to ${path} finished!`);
        }

        return items;
    }

    /**
     * Initializes the crawler.
     */
    protected async init(): Promise<void> {
        const run = this.#liveRun;

        if (run === undefined) {
            throw new Error('There is no crawl in progress - `run()` is the only thing that starts one.');
        }

        // Warn once at startup if the internal timeout is shorter than the phases it is meant to outlast. It is
        // floored per request so it will not actually cut them short, but the configured value is then effectively
        // ignored, which is worth flagging. Checked here (not in the constructor) because a subclass sets its
        // navigation timeout only after `super()`.
        const phasesMillis = this.getNavigationTimeoutMillis() + this.#resolveRequestHandlerTimeoutMillis(undefined);
        if (this.internalTimeoutMillis < phasesMillis) {
            this.log.warning(
                `CRAWLEE_INTERNAL_TIMEOUT (${this.internalTimeoutMillis / 1000}s) is shorter than the navigation ` +
                    `and request handler timeouts combined (${phasesMillis / 1000}s); it will be raised per request ` +
                    `so it does not cut them short.`,
            );
        }

        await this.getRequestManager();
    }

    /**
     * The navigation timeout (pre-navigation hooks, navigation, and post-navigation hooks) in milliseconds, used
     * to size the internal request timeout. `BasicCrawler` has no navigation phase, so this is 0; the HTTP and
     * browser crawlers override it with their `navigationTimeoutSecs`.
     */
    protected getNavigationTimeoutMillis(): number {
        return 0;
    }

    /**
     * Runs the request within the internal timeout, sized to outlast the phases that have their own timeout - the
     * navigation, its hooks, and the request handler - so a legitimately slow request, a per-route override, or a
     * low `CRAWLEE_INTERNAL_TIMEOUT` is not cut short mid-phase. It takes whichever is larger: the configured
     * internal timeout, or this request's combined phase budget.
     */
    async #withRequestTimeout(
        crawlingContext: PendingCrawlingContext,
        work: (finish: () => void) => Promise<void>,
    ): Promise<void> {
        const { request } = crawlingContext;
        const phasesMillis =
            this.getNavigationTimeoutMillis() + this.#resolveRequestHandlerTimeoutMillis(request.label);
        const timeoutMillis = Math.max(this.internalTimeoutMillis, phasesMillis);

        let finish: (() => void) | undefined;
        try {
            await addTimeoutToPromise(
                async () => {
                    const { signal } = timeoutStorage.getStore()!.cancelTask;
                    crawlingContext[timeoutExpiredKey] = () => signal.aborted;
                    finish = this.beginRequestSignal(crawlingContext, signal);
                    await work(finish);
                },
                timeoutMillis,
                `Request timed out after ${timeoutMillis / 1e3} seconds (${request.id}).`,
            );
        } finally {
            finish?.();
        }
    }

    /**
     * Keep cancellation tied to this request even when a browser callback runs in another async context.
     * @internal
     */
    protected beginRequestSignal(
        context: { request: CrawlingRequest } & Partial<CrawlingContext>,
        parent: AbortSignal,
    ): () => void {
        const controller = new AbortController();
        const signal = AbortSignal.any([parent, controller.signal]);
        const bound = Object.assign(context, { signal });

        // Adaptive attempts copy the outer helpers. Bind their HTTP requests to the attempt instead.
        if (context.sendRequest && context.session) {
            context.sendRequest = createSendRequest(
                this.httpClient,
                context.request,
                context.session,
                () => bound.signal,
            );
        }

        return () => {
            if (controller.signal.aborted) return;
            controller.abort();
            // Error handlers and deferred cleanup may still need to send requests.
            Object.assign(context, { signal: new AbortController().signal });
        };
    }

    /**
     * The request handler timeout for a request with the given route label. A router route may override the
     * crawler's own `requestHandlerTimeoutSecs`; anything else falls back to `fallbackMillis`.
     *
     * @param label The request's route label, or `undefined` for the default route / no specific request.
     * @param fallbackMillis Timeout to use when no route overrides it.
     */
    #resolveRequestHandlerTimeoutMillis(
        label: string | undefined,
        fallbackMillis = this.#requestHandlerTimeoutMillis,
    ): number {
        return this.#getRouteTimeoutMillis(label) ?? fallbackMillis;
    }

    /**
     * The timeout the router route with the given label asked for, or `undefined` when it did not override one
     * (or the request handler is not a router at all).
     */
    #getRouteTimeoutMillis(label: string | undefined): number | undefined {
        const getTimeoutSecs = (this.requestHandler as Partial<RouterHandler>).getTimeoutSecs;

        if (typeof getTimeoutSecs !== 'function') {
            return undefined;
        }

        const timeoutSecs = getTimeoutSecs(label);

        return timeoutSecs === undefined ? undefined : timeoutSecs * 1000;
    }

    protected async runRequestHandler(crawlingContext: ExtendedContext): Promise<void> {
        const timeoutMillis = this.#resolveRequestHandlerTimeoutMillis(crawlingContext.request.label);

        await addTimeoutToPromise(
            async () => this.requestHandler(crawlingContext),
            timeoutMillis,
            `requestHandler timed out after ${timeoutMillis / 1000} seconds (${crawlingContext.request.id}).`,
        );
    }

    /**
     * Runs `callback` inside a {@apilink StorageTransaction}, unless transactional storage is disabled.
     * Deliberately does **not** commit on return - the pipeline hands failures to `handleRequestFailure`, so a
     * normal return says nothing about success. `handleRequest` commits on success.
     */
    // oxlint-disable-next-line crawlee/prefer-private-fields -- accessed by tests
    private async runInStorageTransaction<T>(callback: () => Promise<T>): Promise<T> {
        if (!this.#transactionalStorageEnabled) {
            return callback();
        }

        const transaction = createStorageTransaction({
            policy: this.#storageWritePolicy,
            commitTimeoutMillis: this.internalTimeoutMillis,
        });

        let threw = true;
        try {
            const result = await transaction.run(callback);
            threw = false;
            return result;
        } finally {
            if (transaction.state === 'open') {
                // `handleRequest` commits or `handleRequestFailure` rolls back on every normal path, so an open transaction on
                // a normal return is a wiring bug; on a propagating throw (a pipeline-level failure) it is
                // expected. Either way, discard the unvalidated writes; only the former is worth flagging.
                if (!threw) {
                    this.log.error(
                        'Internal error: a storage transaction was still open after the request pipeline ' +
                            'returned normally. Its writes are being discarded. Please report this.',
                    );
                }

                transaction.rollback();
            }

            // Unconditional: `failed` is a terminal state that the branch above never reaches.
            transaction.dispose();
        }
    }

    /**
     * Handles blocked request
     */
    protected throwOnBlockedRequest(statusCode: number) {
        if (this.retryOnBlocked) return;

        if (this.blockedStatusCodes.has(statusCode)) {
            throw new SessionError(`Request blocked - received ${statusCode} status code.`);
        }
    }

    async #isAllowedBasedOnRobotsTxtFile(url: string): Promise<boolean> {
        if (!this.#respectRobotsTxtFile) {
            return true;
        }

        const robotsTxtFile = await this.getRobotsTxtFileForUrl(url);
        const userAgent = typeof this.#respectRobotsTxtFile === 'object' ? this.#respectRobotsTxtFile?.userAgent : '*';

        if (robotsTxtFile) {
            const crawlDelay = robotsTxtFile.getCrawlDelay(userAgent);
            if (crawlDelay !== undefined) {
                this.#applyCrawlDelay(url, crawlDelay);
            }
        }

        return !robotsTxtFile || robotsTxtFile.isAllowed(url, userAgent);
    }

    /**
     * Records an HTTP 429 against the URL's domain so the request manager can hold the retry back.
     *
     * @param retryAfterHeader The raw `Retry-After` response header, if the server sent one.
     * @returns `true` if the manager took responsibility for the delay, in which case the caller should throw
     *  {@apilink RequestThrottledError} rather than treating the response as a blocked session.
     */
    protected recordDomainRateLimit(url: string, retryAfterHeader?: string | null): boolean {
        if (
            this.requestManager?.recordPacingSignal({
                reason: 'rateLimited',
                url,
                waitMs: parseRetryAfterHeader(retryAfterHeader) ?? undefined,
            })
        ) {
            return true;
        }

        const domain = hostnameOrUrl(url);
        this.log.warningOnce(
            `"${domain}" responded with HTTP 429 (Too Many Requests), but the crawler's request manager does not ` +
                'pace that domain, so the response is handled like any other, with no per-domain delay. Set ' +
                `\`sameDomainDelaySecs\`, or pass a \`ThrottlingRequestManager\` covering "${domain}" as ` +
                '`requestManager`, to honour `Retry-After` and apply exponential backoff instead.',
        );

        return false;
    }

    /** Hands a robots.txt `Crawl-delay` to the request manager, warning if it will not be honoured. */
    #applyCrawlDelay(url: string, delaySeconds: number): void {
        // robots.txt is per-origin; `hostname` is the closest pacing scope and errs wide (http and https to one
        // host share a clock).
        if (
            this.requestManager?.recordPacingSignal({
                reason: 'minInterval',
                url,
                intervalMs: delaySeconds * 1000,
                scope: 'hostname',
            })
        ) {
            return;
        }

        const domain = hostnameOrUrl(url);
        this.log.warningOnce(
            `robots.txt for "${domain}" defines a crawl-delay of ${delaySeconds}s, but the crawler's request ` +
                'manager does not pace that domain, so its requests will not be paced. Set ' +
                `\`sameDomainDelaySecs\`, or pass a \`ThrottlingRequestManager\` covering "${domain}" as ` +
                '`requestManager`.',
        );
    }

    /** @internal */
    protected async getRobotsTxtFileForUrl(url: string): Promise<RobotsTxtFile | undefined> {
        if (!this.#respectRobotsTxtFile) {
            return undefined;
        }

        try {
            const origin = new URL(url).origin;
            const cachedRobotsTxtFile = this.#robotsTxtFileCache.get(origin);

            if (cachedRobotsTxtFile) {
                return cachedRobotsTxtFile;
            }

            // Fetch robots.txt the way pages are fetched: through the crawler's HTTP client, with a session's browser
            // fingerprint and proxy. Sites with bot protection answer a bare request with 4xx or 5xx, and that status
            // alone would then decide whether everything is allowed or disallowed.
            const robotsTxtFile = await RobotsTxtFile.find(url, {
                httpClient: this.httpClient,
                session: await this.sessionPool.getSession(),
                timeoutMillis: 30_000,
                logger: this.log,
            });
            this.#robotsTxtFileCache.add(origin, robotsTxtFile);

            return robotsTxtFile;
        } catch (e: any) {
            this.log.warning(`Failed to fetch robots.txt for request ${url}`);
            return undefined;
        }
    }

    async #pauseOnMigration() {
        // Not `#dispatchingRun`: an event manager may replay a past `MIGRATING`/`ABORTING` as soon as `run()`
        // subscribes, before dispatching starts. Keeping such a run from ever starting is the point.
        const run = this.#liveRun;

        if (run) {
            await run.pause(SAFE_MIGRATION_WAIT_SECS).catch((err) => {
                if (err.message.includes('running tasks did not finish')) {
                    this.log.error(
                        'The crawler was paused due to migration to another host, ' +
                            "but some requests did not finish in time. Those requests' results may be duplicated.",
                    );
                } else {
                    throw err;
                }
            });
        }

        // Captures the statistics changed while draining above. No PERSIST_STATE event is tied to the drain:
        // the periodic one is unrelated, and the one the platform emits on migration arrives before any of this.
        await this.statistics.persistState?.();
    }

    /**
     * Fetches the next request to process from the underlying request provider.
     */
    async #fetchNextRequest(signal?: AbortSignal) {
        if (this.requestManager === undefined) {
            throw new Error(`fetchNextRequest called on an uninitialized crawler`);
        }

        return this.requestManager.fetchNextRequest({ signal });
    }

    /** Runs the request handler and marks the request as handled. Failures are left to `handleRequestFailure`. */
    // oxlint-disable-next-line crawlee/prefer-private-fields -- patched by @crawlee/otel
    private async handleRequest(crawlingContext: ExtendedContext, requestSource: IRequestManager, finish: () => void) {
        // An earlier phase we cannot cancel (e.g. a slow `extendContext`) may have run past the internal timeout,
        // which already failed the request in `runTaskFunction`. Bail before running the handler so it does not
        // execute (and re-report) on top of a request the crawler has already moved past.
        if ((crawlingContext as PendingCrawlingContext)[timeoutExpiredKey]?.()) {
            return;
        }

        const { request } = crawlingContext;

        request.state = RequestState.REQUEST_HANDLER;
        try {
            await this.runRequestHandler(crawlingContext);
        } finally {
            finish();
        }

        // A handler cancelled by the internal timeout returns normally (its frame swallows the cancellation).
        if ((crawlingContext as PendingCrawlingContext)[timeoutExpiredKey]?.()) {
            return;
        }

        // Commit *before* marking the request as handled, so a commit failure fails the request and
        // it is retried. This also closes the transaction, so everything below passes through.
        // Opened by `runInStorageTransaction`; absent when disabled or when the subclass opens its own.
        await currentStorageTransaction()?.commit();

        await this.#markRequestAsHandled(requestSource, request);

        this.statistics.recordRequestSuccess(request.id || request.uniqueKey, request.retryCount);

        // reclaim session if request finishes successfully
        request.state = RequestState.DONE;
        crawlingContext.session.markGood();
    }

    /**
     * Handles a request that failed anywhere in the context pipeline - a middleware (e.g. navigation or its hooks)
     * or `handleRequest`. Runs inside the pipeline call, so the cleanups (e.g. closing the page) only fire after the
     * error handler has seen the context.
     */
    async #handleRequestFailure(
        rawError: unknown,
        crawlingContext: PendingCrawlingContext,
        requestSource: IRequestManager,
    ) {
        const { request } = crawlingContext;

        // Roll back *before* any error handler runs - error handlers write to real storage precisely
        // because the transaction is already closed. A no-op when the commit in `handleRequest` succeeded.
        currentStorageTransaction()?.rollback();

        // `runTaskFunction` already handled the request when the internal timeout fired; this is the late failure of
        // work that kept running, often just its next `tryCancel()`.
        if (crawlingContext[timeoutExpiredKey]?.()) {
            return;
        }

        // Error handling has a timeout of its own, and must not be cut short (and handled again) by the request timeout.
        await suspendTimeout(async () => {
            const unwrappedError = this.#unwrapError(rawError);
            // A failing or timed out `onSkippedRequest` makes this an ordinary failure, so the request gets retried.
            const err =
                unwrappedError instanceof ContextPipelineInterruptedError
                    ? await this.#trySkipRequest(unwrappedError, request, requestSource)
                    : unwrappedError;

            if (err) {
                await this.#runErrorHandler(err, crawlingContext as CrawlingContext, requestSource);
            }
        });
    }

    async #runErrorHandler(err: Error, context: CrawlingContext, requestSource: IRequestManager) {
        const { request } = context;
        const retryCountBefore = request.retryCount;

        try {
            request.state = RequestState.ERROR_HANDLER;
            await addTimeoutToPromise(
                async () => this.requestFunctionErrorHandler(err, context, requestSource),
                this.internalTimeoutMillis,
                `Handling request failure of ${request.url} (${request.id}) timed out after ${
                    this.internalTimeoutMillis / 1e3
                } seconds.`,
            );
            // The error handler may have set `SKIPPED`; TS keeps the narrowing from the assignment above.
            if ((request.state as RequestState) !== RequestState.SKIPPED) {
                request.state = RequestState.DONE;
            }
        } catch (secondaryError) {
            const unwrappedSecondaryError = this.#unwrapError(secondaryError);
            const timedOut = unwrappedSecondaryError instanceof TimeoutError;
            request.state = RequestState.ERROR;

            if (timedOut) {
                // Not worth crashing the crawler over. The request's state is unknown, so it gets retried - and the
                // retry is counted, so that an error handler that always times out does not retry it forever.
                this.log.warning(unwrappedSecondaryError.message);
                if (request.retryCount === retryCountBefore) {
                    request.retryCount++;
                }
            } else if (!(unwrappedSecondaryError instanceof CriticalError)) {
                // avoid reprinting the same critical error multiple times, as it will be printed by Nodejs at the end anyway
                const apifySpecific = process.env.APIFY_IS_AT_HOME
                    ? `This may have happened due to an internal error of Apify's API or due to a misconfigured crawler.`
                    : '';
                this.log.exception(
                    unwrappedSecondaryError,
                    'An exception occurred during handling of failed request. ' +
                        `This places the crawler and its underlying storages into an unknown state and crawling will be terminated. ${apifySpecific}`,
                );
            }

            // Safety net - the error handler neither marked the request as handled nor reclaimed it (e.g. after a
            // CriticalError). Reclaiming a request that is no longer in progress is a harmless no-op on the storage backend.
            try {
                await this.#reclaimRequest(requestSource, request);
            } catch {
                // The request was never in progress, or could not be reclaimed. Either way it's fine.
            }

            if (!timedOut) {
                throw unwrappedSecondaryError;
            }
        }

        // decrease the session score if the request fails (but the error handler did not throw);
        // skip when the error is a SessionError, which already retired the session
        if (!this.#errorAbsolvesSession(err)) {
            context.session?.markBad();
        }
    }

    /**
     * Generator function that yields requests injected with the given crawl depth.
     * @internal
     */
    protected async *addCrawlDepthRequestGenerator(
        requests: RequestsLike,
        newRequestDepth: number,
    ): AsyncGenerator<Source, void, undefined> {
        for await (const request of requests) {
            if (typeof request === 'string') {
                yield { url: request, crawlDepth: newRequestDepth };
            } else if (request instanceof Request) {
                const crawlee: CrawlingRequestData = ((request.userData as Dictionary).__crawlee ??= {});
                crawlee.crawlDepth ??= newRequestDepth;
                yield request;
            } else {
                request.crawlDepth ??= newRequestDepth;
                yield request;
            }
        }
    }

    /**
     * Runs a call under the internal timeout, handing it the signal that aborts when the timeout fires. The call
     * is not retried - for request manager calls that is up to the manager and its storage backend.
     */
    async #withDeadline<T>(call: (signal: AbortSignal) => Promise<T>, timeoutMessage: string): Promise<T> {
        return addTimeoutToPromise(
            async () => call(timeoutStorage.getStore()!.cancelTask.signal),
            this.internalTimeoutMillis,
            timeoutMessage,
        );
    }

    async #markRequestAsHandled(source: IRequestManager, request: CrawlingRequest) {
        await this.#withDeadline(
            (signal) => source.markRequestAsHandled(request, { signal }),
            `Marking request ${request.url} (${request.id}) as handled timed out after ${
                this.internalTimeoutMillis / 1e3
            } seconds.`,
        );
    }

    async #reclaimRequest(source: IRequestManager, request: CrawlingRequest, forefront = false) {
        await this.#withDeadline(
            (signal) => source.reclaimRequest(request, { forefront, signal }),
            `Reclaiming request ${request.url} (${request.id}) timed out after ${
                this.internalTimeoutMillis / 1e3
            } seconds.`,
        );
    }

    /**
     * Whether the request manager has a request ready for processing. A manager that is only `waiting` also gets a
     * wake-up scheduled, so a paced crawl resumes on its clock rather than on the task loop's polling interval.
     */
    async #isTaskReadyFunction() {
        if (this.requestManager === undefined) {
            return false;
        }

        const state = await this.requestManager.checkReadiness();

        if (state.status === 'waiting' && state.readyAt !== undefined) {
            this.#run?.scheduleWake(state.readyAt);
        }

        return state.status === 'ready';
    }

    /**
     * Unwraps errors thrown by the context pipeline to get the actual user error.
     * RequestHandlerError, ContextPipelineInitializationError and ContextPipelineCleanupError wrap the actual error.
     */
    #unwrapError(error: unknown): Error {
        if (
            error instanceof RequestHandlerError ||
            error instanceof ContextPipelineInitializationError ||
            error instanceof ContextPipelineCleanupError
        ) {
            return this.#unwrapError(error.cause);
        }
        return error as Error;
    }

    /**
     * Handles errors thrown by user provided requestHandler()
     */
    // oxlint-disable-next-line crawlee/prefer-private-fields -- patched by @crawlee/otel
    private async requestFunctionErrorHandler(
        error: Error,
        crawlingContext: CrawlingContext,
        source: IRequestManager,
    ): Promise<void> {
        const { request } = crawlingContext;

        if (error instanceof RequestThrottledError) {
            // The domain told us to come back later, so the request was never really attempted. Put it back where
            // it was, without recording a failure - it costs neither a retry nor session reputation.
            this.log.debug(`Deferring request because its domain is rate-limiting us. ${error.message}`, {
                id: request.id,
                url: request.url,
            });
            await this.#reclaimRequest(source, request, true);
            return;
        }

        request.pushErrorMessage(error);

        if (error instanceof CriticalError) {
            throw error;
        }

        const shouldRetryRequest = this.#canRequestBeRetried(request, error);

        if (shouldRetryRequest) {
            await this.statistics.errorTrackerRetry.addAsync(error, crawlingContext);
            try {
                await this.#errorHandler?.(
                    crawlingContext as CrawlingContext & Partial<ExtendedContext>, // valid cast - ExtendedContext transitively extends CrawlingContext
                    error,
                );
            } catch (handlerError) {
                if (handlerError instanceof ContextPipelineInterruptedError) {
                    const skipError = await this.#trySkipRequest(handlerError, request, source);
                    if (!skipError) {
                        return;
                    }
                    // Retry for the original error. Routing `skipError` through `errorHandler` again
                    // would loop forever with a handler that always skips.
                    this.log.warning(`Skipping request ${request.url} failed, retrying it instead.`, {
                        error: skipError.message,
                    });
                } else {
                    throw handlerError;
                }
            }

            if (error instanceof SessionError) {
                crawlingContext.session?.retire();
            }

            if (!request.noRetry) {
                request.retryCount++;
                this.statistics.registerRetry?.(request.retryCount);

                const { url, retryCount, id } = request;

                // We don't want to see the stack trace in the logs by default, when we are going to retry the request.
                // Thus, we print the full stack trace only when CRAWLEE_VERBOSE_LOG environment variable is set to true.
                const message = this.getMessageFromError(error);
                this.log.warning(`Reclaiming failed request back to the list or queue. ${message}`, {
                    id,
                    url,
                    retryCount,
                });

                await this.#reclaimRequest(source, request);
                return;
            }
        }

        if (error instanceof SessionError) {
            crawlingContext.session?.retire();
        }

        // If the request is non-retryable, the error and snapshot aren't saved in the errorTrackerRetry object.
        // Therefore, we pass the crawlingContext to the errorTracker.add method, enabling snapshot capture.
        // This is to make sure the error snapshot is not duplicated in the errorTrackerRetry and errorTracker objects.
        const { noRetry, maxRetries } = request;
        if (noRetry || !maxRetries) {
            await this.statistics.errorTracker.addAsync(error, crawlingContext);
        } else {
            this.statistics.errorTracker.add(error);
        }

        // If we get here, the request is either not retryable
        // or failed more than retryCount times and will not be retried anymore.
        // Mark the request as failed and do not retry.
        await this.#markRequestAsHandled(source, request);
        this.statistics.recordRequestFailure(request.id || request.uniqueKey, request.retryCount);

        await this.handleFailedRequestHandler(crawlingContext, error); // This function prints an error message.
    }

    /** Settles a skipped request. Returns the error that prevented that, leaving the request untouched if `onSkippedRequest` failed. */
    async #trySkipRequest(
        error: ContextPipelineInterruptedError,
        request: CrawlingRequest,
        source: IRequestManager,
    ): Promise<Error | undefined> {
        try {
            await addTimeoutToPromise(
                async () => this.#handleSkippedRequest({ request, reason: error.reason, message: error.skipMessage }),
                this.internalTimeoutMillis,
                `onSkippedRequest for ${request.url} (${request.id}) timed out after ${this.internalTimeoutMillis / 1e3} seconds.`,
            );
            request.state = RequestState.SKIPPED;
            request.noRetry = true;
            await this.#markRequestAsHandled(source, request);
            this.statistics.discardRequestRecord(request.id || request.uniqueKey);
            return undefined;
        } catch (settleError) {
            return this.#unwrapError(settleError);
        }
    }

    // oxlint-disable-next-line crawlee/prefer-private-fields -- patched by @crawlee/otel
    private async handleFailedRequestHandler(crawlingContext: CrawlingContext, error: Error): Promise<void> {
        // Always log the last error regardless if the user provided a failedRequestHandler
        const { id, url, method, uniqueKey } = crawlingContext.request;
        const message = this.getMessageFromError(error, true);

        this.log.error(`Request failed and reached maximum retries. ${message}`, { id, url, method, uniqueKey });

        try {
            await this.#failedRequestHandler?.(
                crawlingContext as CrawlingContext & Partial<ExtendedContext>, // valid cast - ExtendedContext transitively extends CrawlingContext
                error,
            );
        } catch (handlerError) {
            if (!(handlerError instanceof ContextPipelineInterruptedError)) throw handlerError;
            this.log.warning(
                `skipRequest() has no effect in failedRequestHandler, request ${url} (${id}) has already failed.`,
            );
        }
    }

    /**
     * Resolves the most verbose error message from a thrown error
     * @param error The error received
     * @returns The message to be logged
     */
    protected getMessageFromError(error: Error, forceStack = false): string {
        if ([TypeError, SyntaxError, ReferenceError].some((type) => error instanceof type)) {
            forceStack = true;
        }

        const stackLines = error?.stack ? error.stack.split('\n') : new Error().stack!.split('\n').slice(2);

        const baseDir = process.cwd();
        const userLine = stackLines.find((line) => line.includes(baseDir) && !line.includes('node_modules'));

        if (error instanceof TimeoutError) {
            // stack in timeout errors does not really help
            return (process.env.CRAWLEE_VERBOSE_LOG && error.stack) || error.message;
        }

        return process.env.CRAWLEE_VERBOSE_LOG || forceStack
            ? (error.stack ?? [error.message || error, ...stackLines].join('\n'))
            : [error.message || error, userLine].join('\n');
    }

    /**
     * Whether the session should be spared for this error - either because it was already retired, or because the
     * failure says nothing about the session (a rate limit is a property of the domain).
     */
    #errorAbsolvesSession(error: Error): boolean {
        return (
            error instanceof SessionError ||
            error instanceof RequestThrottledError ||
            error instanceof ContextPipelineInterruptedError ||
            error instanceof DownloadStartedError
        );
    }

    #canRequestBeRetried(request: CrawlingRequest, error: Error) {
        // Request should never be retried, or the error encountered makes it not able to be retried.
        if (request.noRetry || error instanceof NonRetryableError) {
            return false;
        }

        // User requested retry (we ignore retry count here as its explicitly told by the user to retry)
        if (error instanceof RetryRequestError) {
            return true;
        }

        // Ensure there are more retries available for the request
        const maxRequestRetries = request.maxRetries ?? this.#maxRequestRetries;
        return request.retryCount < maxRequestRetries;
    }

    /**
     * Ends the run in progress immediately, without waiting for the requests already in flight.
     *
     * This runs at the end of every {@apilink BasicCrawler.run|`run()`}, so what it releases is per-run only, and
     * a repeated `run()` has to find everything it needs either intact or re-establishable. What outlives a run is
     * released by {@apilink BasicCrawler.destroy|`destroy()`} instead.
     *
     * To stop the crawler gracefully (waiting for all running requests to finish), use {@apilink BasicCrawler.stop|`crawler.stop()`} instead.
     */
    async teardown(): Promise<void> {
        // First, so that the pool writes its final state once - its teardown stops it listening before the
        // persistence event below goes out.
        await this.#sessionPoolDep.ifOwned(async (pool) => pool.teardown());

        // The event manager outlives the run, so the state of the run is persisted by an explicit event.
        const eventManager = serviceLocator.getEventManager();
        eventManager.emit(EventType.PERSIST_STATE, { isMigrating: false });
        await eventManager.waitForAllListenersToComplete();

        await this.#run?.end();
    }

    /**
     * Releases what the crawler owns beyond a single run — in the browser crawlers, the browser pool. A finished
     * `run()` has already released everything a run owns, so this is only needed before dropping a crawler you
     * could otherwise have run again. It also frees the crawler's {@apilink BasicCrawlerOptions.id|`id`} for a new
     * crawler.
     */
    async destroy(): Promise<void> {
        try {
            // An abandoned run - one whose `run()` never returned - would otherwise keep dispatching requests.
            await this.#run?.end();
        } finally {
            BasicCrawler.#releaseIdentity(this.#identity);
        }
    }

    async [Symbol.asyncDispose](): Promise<void> {
        await this.destroy();
    }

    protected getCookieHeaderFromRequest(request: Request) {
        if (request.headers?.Cookie && request.headers?.cookie) {
            this.log.warning(
                `Encountered mixed casing for the cookie headers for request ${request.url} (${request.id}). Their values will be merged.`,
            );
            return mergeCookies(request.url, [request.headers.cookie, request.headers.Cookie]);
        }

        return request.headers?.Cookie || request.headers?.cookie || '';
    }

    #requestMatchesEnqueueStrategy(request: CrawlingRequest) {
        // If `skipNavigation` was used, just return `true`
        try {
            // eslint-disable-next-line @typescript-eslint/no-unused-expressions
            request.loadedUrl;
        } catch (err) {
            if (err instanceof NavigationSkippedError) {
                return true;
            }

            throw err;
        }

        const { url, loadedUrl } = request;

        const strategy = request.enqueueStrategy;

        // No strategy set, so we assume it matches, or it was added outside of enqueueLinks
        if (!strategy) {
            return true;
        }

        // If we somehow don't have a loadedUrl, we can't check the strategy anyways, assume it matches
        if (!loadedUrl) {
            return true;
        }

        return matchesEnqueueStrategy(strategy, new URL(loadedUrl), new URL(url));
    }
}

export interface CrawlerAddRequestsOptions extends AddRequestsBatchedOptions, EnqueueUrlsOptions {}

export interface CrawlerAddRequestsResult extends AddRequestsBatchedResult {}

export interface CrawlerRunOptions extends CrawlerAddRequestsOptions {}

/** The hostname of `url`, falling back to the whole string when it is not parseable - for log messages only. */
function hostnameOrUrl(url: string): string {
    return URL.canParse(url) ? new URL(url).hostname : url;
}

/**
 * Creates new {@apilink Router} instance that works based on request labels.
 * This instance can then serve as a {@apilink BasicCrawlerOptions.requestHandler|`requestHandler`} of our {@apilink BasicCrawler}.
 * Defaults to the {@apilink BasicCrawlingContext}.
 *
 * > Serves as a shortcut for using `Router.create<BasicCrawlingContext>()`.
 *
 * ```ts
 * import { BasicCrawler, createBasicRouter } from 'crawlee';
 *
 * const router = createBasicRouter();
 * router.addHandler('label-a', async (ctx) => {
 *    ctx.log.info('...');
 * });
 * router.addDefaultHandler(async (ctx) => {
 *    ctx.log.info('...');
 * });
 *
 * const crawler = new BasicCrawler({
 *     requestHandler: router,
 * });
 * await crawler.run();
 * ```
 */
export function createBasicRouter<
    Context extends BasicCrawlingContext = BasicCrawlingContext,
    Routes extends Record<keyof Routes, Dictionary> = Record<string, GetUserDataFromRequest<Context['request']>>,
>(routes?: RouterRoutes<Context, Routes>): RouterHandler<Context, Routes>;
export function createBasicRouter<
    Context extends BasicCrawlingContext = BasicCrawlingContext,
    UserData extends Dictionary = GetUserDataFromRequest<Context['request']>,
>(routes?: RouterRoutes<Context, Record<string, UserData>>): RouterHandler<Context, Record<string, UserData>>;
export function createBasicRouter(routes?: RouterRoutes<any, any>) {
    return Router.create<any, any>(routes);
}
