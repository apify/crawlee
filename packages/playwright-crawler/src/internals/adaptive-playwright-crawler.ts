import type { BrowserHook, LoadedRequest, RouterHandler, RouteSchemas, RoutesFromSchemas } from '@crawlee/browser';
import { setTimeout as delay } from 'node:timers/promises';
import { isDeepStrictEqual } from 'node:util';

import type {
    BasicCrawlerOptions,
    CrawlingContext,
    EnqueueLinksOptions,
    ExtractLinksOptions,
    GetUserDataFromRequest,
    RestrictedCrawlingContext,
    RouterRoutes,
    StatisticStateExtensionOptions,
} from '@crawlee/basic';
import {
    BasicCrawler,
    ContextPipeline,
    ContextPipelineCleanupError,
    ContextPipelineInitializationError,
    ContextPipelineInterruptedError,
    navigationDeadlineKey,
    RequestHandlerError,
    resolveBaseUrlForEnqueueLinksFiltering,
    Router,
    Statistics,
} from '@crawlee/basic';
import { CrawlingRequest, extractUrlsFromPage } from '@crawlee/browser';
import type { CheerioCrawlerOptions, CheerioCrawlingContext } from '@crawlee/cheerio';
import { CheerioCrawler, HttpStatusCodeError, ProxyError } from '@crawlee/cheerio';
import { ResponseWithUrl } from '@crawlee/http-client';
import type {
    AddRequestsBatchedResult,
    CrawleeLogger,
    StorageTransaction,
    StorageTransactionView,
    StorageWritePolicy,
} from '@crawlee/core';
import {
    createStorageTransaction,
    EnqueueStrategy,
    OwnedOrInjected,
    SessionError,
    SessionRetiredError,
} from '@crawlee/core';
import type { Dictionary, Awaitable } from '@crawlee/types';
import { extractUrlsFromCheerio, MutationJournal, parseArgument } from '@crawlee/utils/internal';
import { type Cheerio, type CheerioAPI } from 'cheerio';
import type { AnyNode } from 'domhandler';
import type { Page } from 'playwright';
import { z } from 'zod';

import { addTimeoutToPromise, TimeoutError } from '@apify/timeout';

import type {
    PlaywrightCrawlerOptions,
    PlaywrightCrawlingContext,
    PlaywrightGotoOptions,
    PlaywrightHook,
} from './playwright-crawler.js';
import { PlaywrightCrawler } from './playwright-crawler.js';
import {
    type IRenderingTypePredictor,
    type RenderingType,
    RenderingTypePredictor,
} from './utils/rendering-type-prediction.js';

class AdaptiveContextError extends Error {}

/**
 * Tells whether a failed static detection attempt says nothing about whether the page needs a browser.
 *
 * Fetch failures, timeouts, proxy errors, and 429s paced by a `ThrottlingRequestManager` are inconclusive.
 * Blocks (`SessionError` other than proxy/connection or session-retirement errors), error status codes
 * (`HttpStatusCodeError`), hooks accessing browser-only context (`AdaptiveContextError`), and handler errors
 * (`RequestHandlerError`) still count as `clientOnly`.
 */
function isInconclusiveStaticFailure(error: unknown): boolean {
    if (error instanceof TimeoutError || error instanceof ContextPipelineCleanupError) {
        return true;
    }

    if (error instanceof ContextPipelineInitializationError) {
        const { cause } = error;
        if (cause instanceof SessionError) {
            return cause instanceof ProxyError || cause instanceof SessionRetiredError;
        }

        return !(cause instanceof HttpStatusCodeError || cause instanceof AdaptiveContextError);
    }

    return false;
}

/**
 * Everything one request handler attempt produced. Present whether or not the attempt succeeded - the
 * transaction and the context modifications of a failed attempt still need to be settled by the caller.
 */
type AttemptResult = {
    transaction: StorageTransaction;
    contextModifications: ContextModifications;
    logs: LogProxyCall[];
} & ({ ok: true } | { ok: false; error: unknown });

/**
 * A failed attempt stops before its cleanups (closing the page) until released, so the error handlers still get an
 * open page, as in `BasicCrawler`.
 */
class Attempt {
    readonly #failure = Promise.withResolvers<never>();
    #failed = false;
    readonly #cleanupsReleased = Promise.withResolvers<void>();
    #call: Promise<void> | undefined;
    #context: CrawlingContext | undefined;
    #heldBeforeCleanups = false;
    #releaseDeferred = false;

    constructor(readonly transaction: StorageTransaction) {
        this.#failure.promise.catch(() => {});
    }

    /** Settles without waiting for a failed run's cleanups. */
    async run<Context extends CrawlingContext>(
        pipeline: ContextPipeline<CrawlingContext, Context>,
        context: CrawlingContext,
        consumer: (context: Context) => Awaitable<unknown>,
    ): Promise<void> {
        this.#context = context;
        this.#call = pipeline.call(context, consumer, async (error) => {
            this.#heldBeforeCleanups = true;
            this.fail(error);
            await this.#cleanupsReleased.promise;
            throw error;
        });
        await Promise.race([this.#call, this.#failure.promise]);
    }

    fail(reason: unknown): void {
        this.#failed = true;
        this.#failure.reject(reason);
    }

    /** Stops waiting for `handler` once the run fails - a timeout does not stop it. */
    abandonable<Context>(handler: (context: Context) => Awaitable<unknown>) {
        return async (context: Context) => {
            // The run may have failed before the handler starts - then it never starts.
            if (this.#failed) {
                return this.#failure.promise;
            }
            return Promise.race([handler(context), this.#failure.promise]);
        };
    }

    /** Idempotent. */
    async release(): Promise<void> {
        this.#cleanupsReleased.resolve();
        // Not waited for if still in a middleware or a non-abandonable handler.
        if (this.#heldBeforeCleanups) {
            await this.#call?.catch((error: unknown) => {
                if (error instanceof ContextPipelineCleanupError) throw error;
            });
        }
    }

    /** Lets the error handlers, which get the outer `context`, use this attempt's page and helpers. */
    exposeToErrorHandlers(context: CrawlingContext): void {
        this.#releaseDeferred = true;
        // Before the attempt's own `registerDeferredCleanup` replaces the outer one below.
        context.registerDeferredCleanup(async () => this.release());
        const descriptors: PropertyDescriptorMap = Object.getOwnPropertyDescriptors(this.#context ?? {});
        for (const key of Reflect.ownKeys(descriptors)) {
            // The attempt-bound helpers (non-configurable, see `#crawlOne`) and the navigation deadline stay here.
            if (descriptors[key].configurable === false || key === navigationDeadlineKey) {
                delete descriptors[key];
            }
        }
        Object.defineProperties(context, descriptors);
    }

    async settle(): Promise<void> {
        try {
            if (!this.#releaseDeferred) {
                await this.release();
            }
        } finally {
            // Closed even when a cleanup threw - the writes it still holds must never reach storage.
            this.transaction.rollback();
            this.transaction.dispose();
        }
    }
}

/**
 * The writes an attempt made to the shared `request` and `useState()` objects. Kept for an attempt whose
 * outcome stands (committed, or failed and handed to the retry logic), reverted for one that is discarded.
 */
interface ContextModifications {
    request: MutationJournal;
    state: MutationJournal;
}

const adaptiveStatisticStateSchema = z.object({
    /** How many requests were handled by the HTTP-only request handler. */
    httpOnlyRequestHandlerRuns: z.number().default(0),

    /** How many requests were handled in a browser. */
    browserRequestHandlerRuns: z.number().default(0),

    /** How many times the HTTP-only handler produced a result the `resultChecker` rejected. */
    renderingTypeMispredictions: z.number().default(0),
});

/**
 * The extra statistics fields {@apilink AdaptivePlaywrightCrawler} tracks on top of the built-in
 * {@apilink StatisticState} ones. They are available on `crawler.statistics.state` and are persisted with the rest of
 * the statistics.
 */
export type AdaptivePlaywrightCrawlerStatisticState = z.infer<typeof adaptiveStatisticStateSchema>;

/**
 * The {@apilink AdaptivePlaywrightCrawlerStatisticState} fields as a {@apilink Statistics} state extension, defaults
 * and all. A {@apilink Statistics} instance to be injected into an {@apilink AdaptivePlaywrightCrawler} has to carry
 * them - `deserialize.extend()` your own fields onto this one and pass the result as `stateExtension`.
 */
export const adaptivePlaywrightCrawlerStatisticState = {
    deserialize: adaptiveStatisticStateSchema,
};

export interface AdaptivePlaywrightCrawlerContext<
    UserData extends Dictionary = any, // with default to Dictionary we cant use a typed router in untyped crawler
> extends CrawlingContext<UserData> {
    request: LoadedRequest<CrawlingRequest<UserData>>;
    /**
     * The HTTP response, either from the HTTP client or from the initial request from playwright's navigation.
     */
    response: Response;

    /**
     * Playwright Page object. If accessed in HTTP-only rendering, this will throw an error and make the AdaptivePlaywrightCrawlerContext retry the request in a browser.
     */
    page: Page;

    /**
     * Wait for an element matching the selector to appear and return a Cheerio object of all matched elements.
     * Throws when nothing matches - in the HTTP-only run, that makes the crawler retry the request in a browser.
     * Timeout defaults to 5s.
     */
    querySelectorAll(selector: string, timeoutMs?: number): Promise<Cheerio<AnyNode>>;

    /**
     * Like {@apilink AdaptivePlaywrightCrawlerContext.querySelectorAll|`querySelectorAll`}, but returns only the
     * first match.
     */
    querySelectorOne(selector: string, timeoutMs?: number): Promise<Cheerio<AnyNode>>;

    /**
     * Wait for an element matching the selector to appear.
     * Timeout defaults to 5s.
     *
     * **Example usage:**
     * ```ts
     * async requestHandler({ waitForSelector, parseWithCheerio }) {
     *     await waitForSelector('article h1');
     *     const $ = await parseWithCheerio();
     *     const title = $('title').text();
     * });
     * ```
     */
    waitForSelector(selector: string, timeoutMs?: number): Promise<void>;

    /**
     * Returns Cheerio handle for `page.content()`, allowing to work with the data same way as with {@apilink CheerioCrawler}.
     * When provided with the `selector` argument, it will first look for the selector with a 5s timeout.
     *
     * **Example usage:**
     * ```ts
     * async requestHandler({ parseWithCheerio }) {
     *     const $ = await parseWithCheerio();
     *     const title = $('title').text();
     * });
     * ```
     */
    parseWithCheerio(selector?: string, timeoutMs?: number): Promise<CheerioAPI>;

    /**
     * Extracts URLs from the current page, without adding them to the request queue.
     * In a browser, it first waits for an element matching the selector, with a 5s timeout.
     */
    extractLinks(options?: ExtractLinksOptions): Promise<string[]>;

    /**
     * Extracts URLs from the current page and adds them to the request queue.
     *
     * By default, the requests are buffered until the crawler settles on this attempt's result, so the returned
     * `requestId` of a newly added request is provisional, and nothing is added when the attempt is discarded.
     */
    enqueueLinks(options?: EnqueueLinksOptions): Promise<AddRequestsBatchedResult>;
}

interface AdaptiveHookContext extends Pick<
    AdaptivePlaywrightCrawlerContext,
    'id' | 'session' | 'proxyInfo' | 'log' | 'extendTimeout'
> {
    page?: Page;
    request: CrawlingRequest;
    gotoOptions?: PlaywrightGotoOptions;
}

type AdaptiveHook<ContextExtension = Dictionary<never>> = BrowserHook<AdaptiveHookContext, ContextExtension>;

type AdaptivePostNavigationHook<ContextExtension = Dictionary<never>> = BrowserHook<
    Omit<AdaptiveHookContext, 'request'> & { request: LoadedRequest<CrawlingRequest> },
    ContextExtension
>;

/** Passed to {@apilink AdaptivePlaywrightCrawlerOptions.resultChecker} and `resultComparator` alongside the results. */
export interface AdaptiveResultContext {
    /** The request whose handler produced the results. */
    request: CrawlingRequest;
}

export interface AdaptivePlaywrightCrawlerOptions<
    ContextExtension = Dictionary<never>,
    ExtendedContext extends AdaptivePlaywrightCrawlerContext = AdaptivePlaywrightCrawlerContext & ContextExtension,
    Routes extends Record<keyof Routes, Dictionary> = Record<
        string,
        GetUserDataFromRequest<AdaptivePlaywrightCrawlerContext['request']>
    >,
    StatisticStateExtension extends AdaptivePlaywrightCrawlerStatisticState = AdaptivePlaywrightCrawlerStatisticState,
> extends Omit<
    BasicCrawlerOptions<
        AdaptivePlaywrightCrawlerContext,
        ContextExtension,
        ExtendedContext,
        Routes,
        StatisticStateExtension
    >,
    'preNavigationHooks' | 'postNavigationHooks' | 'contextPipelineBuilder'
> {
    /**
     * If set to `true`, TLS/SSL certificate errors are ignored in both attempts: see
     * {@apilink HttpCrawlerOptions.ignoreTlsErrors} for the HTTP-only one, the browser gets Playwright's
     * `ignoreHTTPSErrors` launch option. Can't be combined with `browserOptions.browserPool`,
     * `browserOptions.remoteBrowser` or `browserOptions.launchContext.useIncognitoPages`, which don't use the launch options.
     *
     * @default false
     */
    ignoreTlsErrors?: boolean;

    /** Options of the HTTP-only attempt, forwarded to its {@apilink CheerioCrawler}. */
    httpOptions?: Pick<CheerioCrawlerOptions, 'additionalMimeTypes'>;

    /** Options of the browser attempt, forwarded to its {@apilink PlaywrightCrawler}. */
    browserOptions?: Pick<
        PlaywrightCrawlerOptions,
        'launchContext' | 'headless' | 'browserPool' | 'remoteBrowser' | 'ignoreIframes'
    >;

    /**
     * Timeout for the navigation phase of each attempt, in seconds, shared by the `preNavigationHooks`, the
     * navigation and the `postNavigationHooks`. Applies to both the HTTP-only and the browser attempt. When not
     * set, each attempt keeps its own default: 30 seconds for HTTP-only and 60 seconds for the browser.
     */
    navigationTimeoutSecs?: number;

    /**
     * Async functions that are sequentially evaluated before the navigation. Good for setting additional cookies.
     * The function accepts a subset of the crawling context. If you attempt to access the `page` property during HTTP-only crawling,
     * an exception will be thrown. If it's not caught, the request will be transparently retried in a browser.
     *
     * A hook may optionally return a partial object whose properties are merged into the crawling context,
     * allowing the hook to override context members for subsequent hooks and pipeline stages.
     */
    preNavigationHooks?: AdaptiveHook<ContextExtension>[];

    /**
     * Async functions that are sequentially evaluated after the navigation. Good for checking if the navigation was successful.
     * The function accepts a subset of the crawling context. If you attempt to access the `page` property during HTTP-only crawling,
     * an exception will be thrown. If it's not caught, the request will be transparently retried in a browser.
     *
     * A hook may optionally return a partial object whose properties are merged into the crawling context
     * (e.g. to override `response` after solving a challenge).
     */
    postNavigationHooks?: AdaptivePostNavigationHook<ContextExtension>[];

    /**
     * Specifies the frequency of rendering type detection checks - 0.1 means roughly 10% of requests.
     * Defaults to 0.1 (so 10%).
     */
    renderingTypeDetectionRatio?: number;

    /**
     * An optional callback that is called on the storage writes recorded by the request handler in plain
     * HTTP mode (exposed as a read-only {@apilink StorageTransactionView}).
     * If it returns false, the request is retried in a browser.
     * If no callback is specified, every result is considered valid.
     */
    resultChecker?: (result: StorageTransactionView, context: AdaptiveResultContext) => boolean;

    /**
     * An optional callback that decides whether an error thrown during the plain HTTP request handler
     * should be propagated (instead of falling back to browser navigation).
     *
     * If the callback returns `true`, the error is thrown, triggering the standard retry mechanism.
     * If the callback returns `false` (or is not provided), the error is logged and the crawler
     * falls back to browser navigation (default behavior).
     *
     * @default () => false
     */
    shouldPropagateError?: (error: Error, context: PlaywrightCrawlingContext) => Awaitable<boolean>;

    /**
     * An optional callback used in rendering type detection. On each detection, the result of the plain HTTP run is compared to that of the browser one.
     * If a callback is provided, the contract is as follows:
     *   It the callback returns true or 'equal', the results are considered equal and the target site is considered static.
     *   If it returns false or 'different', the target site is considered client-rendered.
     *   If it returns 'inconclusive', the detection result won't be used.
     * If no result comparator is specified, but there is a `resultChecker`, any site where the `resultChecker` returns true is considered static.
     * If neither `resultComparator` nor `resultChecker` are specified, a deep comparison of returned dataset items is used as a default.
     *
     * For a stricter, ready-made comparator that also takes enqueued requests and key-value store changes into account, see {@apilink fullResultComparator}.
     */
    resultComparator?: (
        resultA: StorageTransactionView,
        resultB: StorageTransactionView,
        context: AdaptiveResultContext,
    ) => boolean | 'equal' | 'different' | 'inconclusive';

    /**
     * A custom rendering type predictor. A predictor passed here is borrowed - the crawler never drives its
     * lifecycle, so set it up yourself (the built-in {@apilink RenderingTypePredictor} needs `initialize()`).
     * Omit the option and the crawler builds its own from `renderingTypeDetectionRatio` - and initializes it.
     */
    renderingTypePredictor?: IRenderingTypePredictor;
}

const proxyLogMethods = [
    'error',
    'exception',
    'softFail',
    'info',
    'debug',
    'perf',
    'warningOnce',
    'deprecated',
] as const;

type LogProxyCall = [log: CrawleeLogger, method: (typeof proxyLogMethods)[number], ...args: unknown[]];

/** The lifecycle {@apilink AdaptivePlaywrightCrawler} drives on the crawlers backing its context pipelines. */
interface InnerCrawlerLifecycle {
    teardown: () => Promise<void>;
    destroy: () => Promise<void>;
}

/**
 * An extension of {@apilink PlaywrightCrawler} that uses a more limited request handler interface so that it is able to switch to HTTP-only crawling when it detects it may be possible.
 *
 * **Example usage:**
 *
 * ```javascript
 * const crawler = new AdaptivePlaywrightCrawler({
 *     renderingTypeDetectionRatio: 0.1,
 *     async requestHandler({ querySelectorAll, pushData, enqueueLinks, request, log }) {
 *         // This function is called to extract data from a single web page
 *         const $prices = await querySelectorAll('span.price')
 *
 *         await pushData({
 *             url: request.url,
 *             price: $prices.filter(':contains("$")').first().text(),
 *         })
 *
 *         await enqueueLinks({ selector: '.pagination a' })
 *     },
 * });
 *
 * await crawler.run([
 *     'http://www.example.com/page-1',
 *     'http://www.example.com/page-2',
 * ]);
 * ```
 */
export class AdaptivePlaywrightCrawler<
    ContextExtension = Dictionary<never>,
    ExtendedContext extends AdaptivePlaywrightCrawlerContext = AdaptivePlaywrightCrawlerContext & ContextExtension,
    Routes extends Record<keyof Routes, Dictionary> = Record<
        string,
        GetUserDataFromRequest<AdaptivePlaywrightCrawlerContext['request']>
    >,
    StatisticStateExtension extends AdaptivePlaywrightCrawlerStatisticState = AdaptivePlaywrightCrawlerStatisticState,
> extends BasicCrawler<
    AdaptivePlaywrightCrawlerContext,
    ContextExtension,
    ExtendedContext,
    Routes,
    StatisticStateExtension
> {
    #renderingTypePredictor: OwnedOrInjected<IRenderingTypePredictor, RenderingTypePredictor>;
    #resultChecker: NonNullable<AdaptivePlaywrightCrawlerOptions['resultChecker']>;
    #shouldPropagateError: NonNullable<AdaptivePlaywrightCrawlerOptions['shouldPropagateError']>;
    #resultComparator: NonNullable<AdaptivePlaywrightCrawlerOptions['resultComparator']>;
    #staticContextPipeline: ContextPipeline<CrawlingContext, ExtendedContext>;
    #browserContextPipeline: ContextPipeline<CrawlingContext, ExtendedContext>;
    #individualRequestHandlerTimeoutMillis: number;

    /**
     * The write policy of the per-attempt transactions. Defaults the request queue to `deferred`:
     * a discarded attempt's enqueues must never reach the queue.
     */
    readonly #attemptWritePolicy: Partial<StorageWritePolicy>;

    /** Owns the browser pool this crawler's runs use, so its per-run resources are released with ours. */
    readonly #browserCrawler: InnerCrawlerLifecycle;

    /** Nothing of its state is per-run, but it owns a session pool that outlives one. */
    readonly #staticCrawler: InnerCrawlerLifecycle;

    /**
     * In-flight rendering type detections, plus the pending results of an asynchronous `storeResult`.
     */
    readonly #activeDetections = new Set<Promise<unknown>>();

    /**
     * Set once `teardown()` starts, so that requests still in the pool stop opening new detections.
     */
    #shutDown = false;

    constructor(
        options: AdaptivePlaywrightCrawlerOptions<
            ContextExtension,
            ExtendedContext,
            Routes,
            StatisticStateExtension
        > = {},
    ) {
        const {
            // Not forwarded to the inner crawlers - an ID may only be held by one live crawler.
            id,
            requestHandler,
            renderingTypeDetectionRatio = 0.1,
            renderingTypePredictor,
            resultChecker,
            shouldPropagateError,
            resultComparator,
            statistics,
            requestHandlerTimeoutSecs = 60,
            errorHandler,
            failedRequestHandler,
            preNavigationHooks = [],
            postNavigationHooks = [],
            extendContext,
            transactionalStorage,
            navigationTimeoutSecs,
            ignoreTlsErrors = false,
            httpOptions,
            browserOptions,
            ...rest
        } = options;

        // The user's value is replaced by `false` in the `super` call below — validate it separately,
        // wrapped in an object so the error still names the field.
        parseArgument(
            { transactionalStorage },
            z.object({ transactionalStorage: BasicCrawler.optionsShape.transactionalStorage }),
            'AdaptivePlaywrightCrawlerOptions',
        );

        // The extra fields are only tracked if the injected instance was built with them - the types enforce that,
        // but plain JS callers would otherwise silently increment `undefined` into a sticky `NaN`. Extend
        // `adaptivePlaywrightCrawlerStatisticState` to satisfy this.
        if (statistics !== undefined) {
            parseArgument(
                statistics.state,
                z.object({
                    httpOnlyRequestHandlerRuns: z.number(),
                    browserRequestHandlerRuns: z.number(),
                    renderingTypeMispredictions: z.number(),
                }),
                'statistics.state',
            );
        }

        // Per-attempt buffering is load-bearing here: the handler runs up to twice per request and the
        // losing attempt's writes must be discardable.
        if (transactionalStorage === false) {
            throw new Error(
                'AdaptivePlaywrightCrawler requires transactional storage - it runs the request handler ' +
                    'multiple times per request and must be able to discard the storage writes of losing ' +
                    'attempts. `transactionalStorage: false` is therefore not supported; a write policy ' +
                    'object is accepted and forwarded to the per-attempt transactions.',
            );
        }

        const { browserPool, remoteBrowser, launchContext } = browserOptions ?? {};
        if (ignoreTlsErrors && (browserPool || remoteBrowser || launchContext?.useIncognitoPages)) {
            throw new Error(
                'AdaptivePlaywrightCrawler: `ignoreTlsErrors` cannot be combined with `browserPool`, `remoteBrowser` ' +
                    'or `launchContext.useIncognitoPages` - configure the browser to ignore TLS errors yourself.',
            );
        }

        super({
            ...rest,
            id,
            errorHandler,
            failedRequestHandler,
            requestHandler,
            requestHandlerTimeoutSecs,
            // The base would build a `Statistics` without the adaptive fields, so provide a default that has them.
            // The cast covers a `StatisticStateExtension` that adds further fields - those can only come from an
            // injected instance, in which case this default is never built.
            statistics:
                statistics ??
                new Statistics({
                    logMessage: `${AdaptivePlaywrightCrawler.name} request statistics:`,
                    stateExtension:
                        adaptivePlaywrightCrawlerStatisticState as StatisticStateExtensionOptions<StatisticStateExtension>,
                    id,
                }),
            contextPipelineBuilder: () => this.#buildContextPipeline(),
            // The base crawler must not wrap requests in a transaction of its own - this crawler opens
            // one per request handler attempt in `crawlOne` instead, forwarding the write policy of the
            // user-facing option (validated above) to those.
            transactionalStorage: false,
        });
        // `this` is not available to mark the default above before `super()`, and it claims its record only later.
        if (statistics === undefined) {
            this.markBuilt(this.statistics);
        }
        this.#individualRequestHandlerTimeoutMillis = requestHandlerTimeoutSecs * 1000;

        // `renderingTypeDetectionRatio` only configures the default predictor - an injected one brings its own
        // detection ratio (and its own state), so the option is ignored in that case.
        this.#renderingTypePredictor = OwnedOrInjected.resolve<IRenderingTypePredictor, RenderingTypePredictor>(
            renderingTypePredictor,
            () => this.markBuilt(new RenderingTypePredictor({ detectionRatio: renderingTypeDetectionRatio, id })),
        );
        this.#attemptWritePolicy = {
            requestQueue: 'deferred',
            ...(typeof transactionalStorage === 'object' ? transactionalStorage : {}),
        };

        this.#resultChecker = resultChecker ?? (() => true);
        this.#shouldPropagateError = shouldPropagateError ?? (() => false);

        if (resultComparator !== undefined) {
            this.#resultComparator = resultComparator;
        } else if (resultChecker !== undefined) {
            this.#resultComparator = (resultA, resultB, context) =>
                this.#resultChecker(resultA, context) && this.#resultChecker(resultB, context);
        } else {
            this.#resultComparator = (resultA, resultB) => {
                return (
                    resultA.datasetItems.length === resultB.datasetItems.length &&
                    resultA.datasetItems.every((itemA, i) => {
                        const itemB = resultB.datasetItems[i];
                        return isDeepStrictEqual(itemA, itemB);
                    })
                );
            };
        }
        // `extendContext` is forwarded to the inner crawlers, which run it *before* navigation (see
        // `BasicCrawler`), keeping the behavior consistent with the non-adaptive crawlers: the
        // extension is visible to the pre/post-navigation hooks and the request handler, but cannot
        // access navigation-dependent members (`page`, `response`, `$`, ...).
        //
        // The adaptive hooks target a subset context (`AdaptiveHookContext`); the casts to the inner
        // crawlers' `PlaywrightHook` type relax that nominal difference. The `ContextPipeline` merges
        // each hook's overrides at runtime regardless of the static type.
        const staticCrawler = new CheerioCrawler({
            ...rest,
            ...httpOptions,
            ignoreTlsErrors,
            statistics: new Statistics({ persistenceOptions: { enable: false } }),
            preNavigationHooks,
            postNavigationHooks,
            extendContext,
            navigationTimeoutSecs,
        });

        const browserCrawler = new PlaywrightCrawler({
            ...rest,
            ...browserOptions,
            ...(ignoreTlsErrors && {
                launchContext: {
                    ...launchContext,
                    launchOptions: { ...launchContext?.launchOptions, ignoreHTTPSErrors: true },
                },
            }),
            statistics: new Statistics({ persistenceOptions: { enable: false } }),
            preNavigationHooks: preNavigationHooks as unknown as PlaywrightHook[],
            postNavigationHooks: postNavigationHooks as unknown as PlaywrightHook[],
            extendContext,
            navigationTimeoutSecs,
        });

        this.#staticCrawler = staticCrawler;
        this.#browserCrawler = browserCrawler;

        // Each attempt needs its own deferred cleanups, and they must share the attempt's cleanup stack: resources the
        // pipeline defers releasing (the page) have to outlive the user's cleanups, which may still use them.
        const deferredCleanup = ContextPipeline.create<CrawlingContext>().compose((_context, onCleanup) => ({
            registerDeferredCleanup: (cleanup: () => Promise<unknown>) => {
                onCleanup(async () => {
                    try {
                        await cleanup();
                    } catch (error) {
                        this.log.debug('Error in deferred cleanup', { error });
                    }
                });
            },
        }));

        this.#staticContextPipeline = deferredCleanup
            .chain(staticCrawler.contextPipeline)
            .compose(this.#adaptCheerioContext.bind(this)) as unknown as ContextPipeline<
            CrawlingContext,
            ExtendedContext
        >;

        this.#browserContextPipeline = deferredCleanup
            .chain(browserCrawler.contextPipeline)
            .compose(this.#adaptPlaywrightContext.bind(this)) as unknown as ContextPipeline<
            CrawlingContext,
            ExtendedContext
        >;
    }

    protected override async init(): Promise<void> {
        // A crawler can be run again after a teardown.
        this.#shutDown = false;
        // Only the predictor we built ourselves is ours to initialize - an injected one is borrowed, so its
        // lifecycle (including restoring persisted state) stays with whoever created it.
        await this.#renderingTypePredictor.ifOwned((predictor) => predictor.initialize());
        return await super.init();
    }

    #buildContextPipeline(): ContextPipeline<CrawlingContext, AdaptivePlaywrightCrawlerContext> {
        const errorMessage = (prop: string) =>
            `The \`${prop}\` property is not available on the outer context pipeline of AdaptivePlaywrightCrawler - it is provided by the inner (static/browser) pipelines`;

        return ContextPipeline.create<CrawlingContext>().compose(async ({ request }) => ({
            get request(): LoadedRequest<CrawlingRequest<Dictionary>> {
                return request as LoadedRequest<CrawlingRequest<Dictionary>>;
            },
            get response(): Response {
                throw new AdaptiveContextError(errorMessage('response'));
            },
            get page(): Page {
                throw new AdaptiveContextError(errorMessage('page'));
            },
            get querySelectorAll(): AdaptivePlaywrightCrawlerContext['querySelectorAll'] {
                throw new AdaptiveContextError(errorMessage('querySelectorAll'));
            },
            get querySelectorOne(): AdaptivePlaywrightCrawlerContext['querySelectorOne'] {
                throw new AdaptiveContextError(errorMessage('querySelectorOne'));
            },
            get waitForSelector(): AdaptivePlaywrightCrawlerContext['waitForSelector'] {
                throw new AdaptiveContextError(errorMessage('waitForSelector'));
            },
            get parseWithCheerio(): AdaptivePlaywrightCrawlerContext['parseWithCheerio'] {
                throw new AdaptiveContextError(errorMessage('parseWithCheerio'));
            },
            get extractLinks(): AdaptivePlaywrightCrawlerContext['extractLinks'] {
                throw new AdaptiveContextError(errorMessage('extractLinks'));
            },
            get enqueueLinks(): AdaptivePlaywrightCrawlerContext['enqueueLinks'] {
                throw new AdaptiveContextError(errorMessage('enqueueLinks'));
            },
        }));
    }

    async #adaptCheerioContext(cheerioContext: CheerioCrawlingContext) {
        const extractLinks = async (options: ExtractLinksOptions = {}) =>
            extractUrlsFromCheerio(
                cheerioContext.$,
                options.selector,
                options.baseUrl ?? cheerioContext.request.loadedUrl,
            );

        return {
            get page(): Page {
                throw new AdaptiveContextError('Page object was used in HTTP-only request handler');
            },
            extractLinks,
            enqueueLinks: async (options: EnqueueLinksOptions = {}) =>
                this.#enqueueLinks(await extractLinks(options), options, cheerioContext.request),
            // `skipNavigation` keeps the inner throwing getter. The body is already consumed (and decoded to UTF-8).
            ...(cheerioContext.request.skipNavigation
                ? {}
                : { response: new ResponseWithUrl(cheerioContext.body, cheerioContext.response) }),
        };
    }

    async #adaptPlaywrightContext(playwrightContext: PlaywrightCrawlingContext) {
        // Capture the original response to avoid infinite recursion when the getter is copied to the context.
        // The inner getter throws with `skipNavigation` or when navigation produced no response; it then stays.
        let originalResponse: PlaywrightCrawlingContext['response'] | undefined;
        try {
            originalResponse = playwrightContext.response;
        } catch {}

        let response: ResponseWithUrl | undefined;
        if (originalResponse) {
            // `headers()` can return repeated headers (e.g. `set-cookie`) joined with `\n`, which `Headers` rejects
            const headers = new Headers();
            for (const { name, value } of await originalResponse.headersArray()) {
                headers.append(name, value);
            }

            // `body()` throws for redirects, `304` cache hits included, and for responses the page navigated away from
            const body = await originalResponse
                .body()
                .catch(async () => Buffer.from(await playwrightContext.page.content()));

            response = new ResponseWithUrl(Uint8Array.from(body), {
                headers,
                status: originalResponse.status(),
                statusText: originalResponse.statusText(),
                url: originalResponse.url(),
            });
        }

        const extractLinks = async (options: ExtractLinksOptions = {}, timeoutMs = 5000) => {
            // TODO consider using `context.parseWithCheerio` to make this universal and avoid code duplication
            const selector = options.selector ?? 'a';
            const locator = playwrightContext.page.locator(selector).first();
            // Wait for client-rendered links, but like the HTTP side, return nothing when there are none.
            await locator.waitFor({ timeout: timeoutMs, state: 'attached' }).catch((error: Error) => {
                if (error.name !== 'TimeoutError') throw error;
            });

            return extractUrlsFromPage(
                playwrightContext.page,
                selector,
                options.baseUrl ?? playwrightContext.request.loadedUrl,
            );
        };

        return {
            ...(response && { response }),
            extractLinks,
            enqueueLinks: async (options: EnqueueLinksOptions = {}, timeoutMs = 5000) =>
                this.#enqueueLinks(await extractLinks(options, timeoutMs), options, playwrightContext.request),
        };
    }

    /**
     * Runs one request handler attempt inside the attempt's {@apilink StorageTransaction}, wrapping the inner
     * (static or browser) context pipeline. The caller owns the outcome and settles the attempt, including
     * closing or reverting the {@apilink ContextModifications}.
     *
     * `request` defaults to the context's; a detection rerun passes a copy so it sees the request as it
     * was before the browser attempt.
     */
    async #crawlOne(
        renderingType: RenderingType,
        context: CrawlingContext,
        useStateFunction: (defaultValue?: Dictionary) => Promise<Dictionary>,
        attempt: Attempt,
        request: CrawlingContext['request'] = context.request,
    ): Promise<AttemptResult> {
        const { transaction } = attempt;

        const logs: LogProxyCall[] = [];

        const contextModifications: ContextModifications = {
            request: new MutationJournal(),
            state: new MutationJournal(),
        };

        const subCrawlerContext = Object.defineProperties(
            {},
            Object.getOwnPropertyDescriptors(context),
        ) as typeof context & { [navigationDeadlineKey]?: number };

        const attemptBoundContextHelpers = {
            request: contextModifications.request.track(request),
            useState: async (defaultValue?: Dictionary) =>
                contextModifications.state.track(await useStateFunction(defaultValue)),
            log: this.#createLogProxy(context.log, logs),
            // The sub-crawler pipeline keeps this attempt's navigation deadline on `subCrawlerContext`, but the
            // outer `extendTimeout` only pushes the deadline it finds on `context`, so push this one as well.
            extendTimeout: (secs: number) => {
                context.extendTimeout(secs);
                if (subCrawlerContext[navigationDeadlineKey] !== undefined) {
                    subCrawlerContext[navigationDeadlineKey] += secs * 1000;
                }
            },
        };

        // Mark attempt-bound helpers as non-configurable so they survive the sub-crawler context pipeline
        // (which would otherwise override them with the sub-crawler's own versions, losing the binding).
        for (const [key, descriptor] of Object.entries(Object.getOwnPropertyDescriptors(attemptBoundContextHelpers))) {
            Object.defineProperty(subCrawlerContext, key, { ...descriptor, configurable: false });
        }

        try {
            const callAdaptiveRequestHandler = async () => {
                if (renderingType === 'static') {
                    await attempt.run(this.#staticContextPipeline, subCrawlerContext, this.requestHandler.bind(this));
                } else if (renderingType === 'clientOnly') {
                    await attempt.run(
                        this.#browserContextPipeline,
                        subCrawlerContext,
                        attempt.abandonable(this.requestHandler.bind(this)),
                    );
                }
            };

            // this crawler overrides `runRequestHandler` and times each rendering-type run itself, so it has
            // to resolve any per-route override too - otherwise routes would be silently ignored here
            const routeTimeoutSecs = (this.requestHandler as Partial<RouterHandler>).getTimeoutSecs?.(
                context.request.label,
            );
            const timeoutMillis =
                routeTimeoutSecs === undefined ? this.#individualRequestHandlerTimeoutMillis : routeTimeoutSecs * 1000;

            await addTimeoutToPromise(
                async () => transaction.run(callAdaptiveRequestHandler),
                timeoutMillis,
                'Request handler timed out',
            );

            return { ok: true, transaction, contextModifications, logs };
        } catch (error) {
            attempt.fail(error);
            return { ok: false, error, transaction, contextModifications, logs };
        }
    }

    protected override async runRequestHandler(crawlingContext: CrawlingContext): Promise<void> {
        const renderingTypePrediction = await this.#renderingTypePredictor.value.predict(crawlingContext.request);
        const shouldDetectRenderingType =
            !this.#shutDown && Math.random() < renderingTypePrediction.detectionProbabilityRecommendation;

        if (!shouldDetectRenderingType) {
            crawlingContext.log.debug(
                `Predicted rendering type ${renderingTypePrediction.renderingType} for ${crawlingContext.request.url}`,
            );
        }

        // Settled only in the `finally` below - the comparators read the journals after `crawlOne` returns.
        const attempts: Attempt[] = [];
        const startAttempt = () => {
            const attempt = new Attempt(
                createStorageTransaction({
                    policy: this.#attemptWritePolicy,
                    commitTimeoutMillis: this.internalTimeoutMillis,
                }),
            );
            attempts.push(attempt);
            return attempt;
        };

        try {
            // A result the `resultChecker` rejected is as good as a detection saying the page needs a browser - but
            // only once the browser run has succeeded. A thrown error says nothing about rendering.
            let resultCheckerRejectedHttpResult = false;

            if (renderingTypePrediction.renderingType === 'static' && !shouldDetectRenderingType) {
                crawlingContext.log.debug(`Running HTTP-only request handler for ${crawlingContext.request.url}`);
                this.statistics.state.httpOnlyRequestHandlerRuns++;

                const httpAttempt = startAttempt();
                const plainHTTPRun = await this.#crawlOne(
                    'static',
                    crawlingContext,
                    crawlingContext.useState,
                    httpAttempt,
                );

                if (
                    plainHTTPRun.ok &&
                    this.#resultChecker(plainHTTPRun.transaction, { request: crawlingContext.request })
                ) {
                    crawlingContext.log.debug(`HTTP-only request handler succeeded for ${crawlingContext.request.url}`);
                    plainHTTPRun.logs.forEach(([log, method, ...args]) => log[method](...(args as [any, any])));
                    this.#keepContextModifications(plainHTTPRun.contextModifications);
                    await plainHTTPRun.transaction.commit();
                    return;
                }

                // Execution will "fall through" and try running the request handler in a browser
                if (!plainHTTPRun.ok) {
                    const actualError =
                        plainHTTPRun.error instanceof RequestHandlerError ||
                        plainHTTPRun.error instanceof ContextPipelineInitializationError
                            ? (plainHTTPRun.error.cause as Error)
                            : (plainHTTPRun.error as Error);

                    if (
                        actualError instanceof ContextPipelineInterruptedError ||
                        (await this.#shouldPropagateError(actualError, crawlingContext as any))
                    ) {
                        this.#keepContextModifications(plainHTTPRun.contextModifications);
                        httpAttempt.exposeToErrorHandlers(crawlingContext);
                        throw actualError;
                    }

                    crawlingContext.log.exception(
                        actualError,
                        `HTTP-only request handler failed for ${crawlingContext.request.url}`,
                    );
                    await httpAttempt.release();
                } else {
                    crawlingContext.log.warning(
                        `HTTP-only request handler returned a suspicious result for ${crawlingContext.request.url}`,
                    );
                    this.statistics.state.renderingTypeMispredictions++;
                    resultCheckerRejectedHttpResult = true;
                }

                // The browser attempt starts from the request and state as they were before the rejected one.
                this.#discardContextModifications(plainHTTPRun.contextModifications, crawlingContext);
            }

            crawlingContext.log.debug(`Running browser request handler for ${crawlingContext.request.url}`);
            this.statistics.state.browserRequestHandlerRuns++;

            const browserAttempt = startAttempt();
            const browserRun = await this.#crawlOne(
                'clientOnly',
                crawlingContext,
                crawlingContext.useState,
                browserAttempt,
            );

            if (!browserRun.ok) {
                // A failed browser attempt is handed to the retry logic with its writes - `userData` stashed for the
                // next attempt must survive.
                this.#keepContextModifications(browserRun.contextModifications);
                browserAttempt.exposeToErrorHandlers(crawlingContext);
                throw browserRun.error;
            }

            try {
                browserRun.logs.forEach(([log, method, ...args]) => log[method](...(args as [any, any])));
                // The `afterStorageCommit` callbacks belong to this attempt, so the detection rerun undoes their
                // writes too - the journals stay open until they have run.
                await browserRun.transaction.commit();
            } finally {
                this.#keepContextModifications(browserRun.contextModifications);
            }

            // Past the shutdown fence, `teardown()` has already drained - and possibly torn down the predictor.
            if (resultCheckerRejectedHttpResult && !this.#shutDown) {
                this.#storeRenderingType(crawlingContext.request, 'clientOnly');
            }

            if (shouldDetectRenderingType) {
                const detectionPromise = (async () => {
                    crawlingContext.log.debug(`Detecting rendering type for ${crawlingContext.request.url}`);
                    // The detection attempt's transaction is never committed - its writes exist only for the
                    // result comparison. It runs on copies of the request and the crawler state with the browser
                    // attempt's writes undone, so both attempts start from the same conditions, and the copies go
                    // away with it.
                    const { request: requestJournal, state: stateJournal } = browserRun.contextModifications;
                    let stateCopy: Dictionary | undefined;
                    const plainHTTPRun = await this.#crawlOne(
                        'static',
                        crawlingContext,
                        async (defaultValue) =>
                            (stateCopy ??= stateJournal.undoOnto(
                                JSON.parse(JSON.stringify(await crawlingContext.useState(defaultValue))),
                            )),
                        startAttempt(),
                        requestJournal.undoOnto(
                            CrawlingRequest.fromSchema(JSON.parse(JSON.stringify(crawlingContext.request))),
                        ),
                    );

                    const detectionResult: RenderingType | undefined = (() => {
                        if (!plainHTTPRun.ok) {
                            return isInconclusiveStaticFailure(plainHTTPRun.error) ? undefined : 'clientOnly';
                        }

                        const comparisonResult = this.#resultComparator(
                            plainHTTPRun.transaction,
                            browserRun.transaction,
                            {
                                request: crawlingContext.request,
                            },
                        );
                        if (comparisonResult === true || comparisonResult === 'equal') {
                            return 'static';
                        }

                        if (comparisonResult === false || comparisonResult === 'different') {
                            return 'clientOnly';
                        }

                        return undefined;
                    })();

                    if (!plainHTTPRun.ok && detectionResult === undefined) {
                        crawlingContext.log.debug(
                            `Static crawler failed during rendering type detection for ${crawlingContext.request.url}; skipping predictor update`,
                            { error: plainHTTPRun.error },
                        );
                    } else {
                        crawlingContext.log.debug(
                            `Detected rendering type ${detectionResult} for ${crawlingContext.request.url}`,
                        );
                    }

                    if (detectionResult !== undefined) {
                        this.#storeRenderingType(crawlingContext.request, detectionResult);
                    }
                })();

                await this.#trackDetection(detectionPromise);
            }
        } finally {
            await Promise.all(attempts.map(async (attempt) => attempt.settle()));
        }
    }

    #keepContextModifications(modifications: ContextModifications): void {
        modifications.request.close();
        modifications.state.close();
    }

    #discardContextModifications(modifications: ContextModifications, { request, log }: CrawlingContext): void {
        // Nothing else writes to a request while its handler runs, so a conflict means a write that bypassed
        // the context (e.g. through a stashed reference) - it stays, but it is not what the retry logic expects.
        modifications.request.revert({
            onConflict: (key) =>
                log.warning(`Request ${request.url}: '${String(key)}' was modified outside the request handler`),
        });
        // The state is shared with concurrent handlers; a conflict is one of them having written the same
        // property meanwhile. Their value wins, and this attempt's write stays with it.
        modifications.state.revert({
            onConflict: (key) =>
                log.debug(`Crawler state '${String(key)}' was changed concurrently; keeping the newer value`),
        });
    }

    #storeRenderingType(request: CrawlingContext['request'], renderingType: RenderingType): void {
        // Deliberately not awaited: a predictor that persists asynchronously gets to keep batching its writes,
        // and `drainRenderingDetections()` catches whatever is still pending.
        const stored = this.#renderingTypePredictor.value.storeResult(request, renderingType);

        if (stored !== undefined) {
            // Nothing downstream awaits this, so a failed write would otherwise be silent.
            void this.#trackDetection(
                Promise.resolve(stored).catch((error) =>
                    this.log.exception(
                        error as Error,
                        `Failed to store the rendering type detection result for ${request.url}`,
                    ),
                ),
            );
        }
    }

    async #enqueueLinks(
        urls: readonly string[],
        options: EnqueueLinksOptions,
        request: RestrictedCrawlingContext['request'],
    ): Promise<AddRequestsBatchedResult> {
        const baseUrl = resolveBaseUrlForEnqueueLinksFiltering({
            enqueueStrategy: options?.strategy,
            finalRequestUrl: request.loadedUrl,
            originalRequestUrl: request.url,
            userProvidedBaseUrl: options?.baseUrl,
        });

        const requestsWithDepth = this.addCrawlDepthRequestGenerator(urls, request.crawlDepth + 1);

        // The per-attempt transaction buffers these (the queue policy defaults to `deferred` here),
        // so a discarded attempt's enqueues never reach the queue.
        return await this.addRequests(requestsWithDepth, {
            ...options,
            baseUrl,
            strategy: options.strategy ?? EnqueueStrategy.SameHostname,
        });
    }

    #createLogProxy(log: CrawleeLogger, logs: LogProxyCall[]) {
        return new Proxy(log, {
            get(target: CrawleeLogger, propertyName: (typeof proxyLogMethods)[number]) {
                if (proxyLogMethods.includes(propertyName)) {
                    return (...args: unknown[]) => {
                        logs.push([target, propertyName, ...args]);
                    };
                }
                const value = Reflect.get(target, propertyName, target);
                // Bind non-intercepted methods to the target instance so private #-fields
                // (e.g. BaseCrawleeLogger.#options, #warningsLogged) do not throw TypeError at runtime.
                if (typeof value === 'function') {
                    return value.bind(target);
                }
                return value;
            },
        });
    }

    #trackDetection<T>(promise: Promise<T>): Promise<T> {
        this.#activeDetections.add(promise);
        // Not `finally()`: the promise it derives would reject on its own and go unhandled. A rejection here
        // belongs to whoever awaits the original, or to `allSettled` in the drain.
        void promise.catch(() => {}).then(() => this.#activeDetections.delete(promise));
        return promise;
    }

    /**
     * Number of rendering type detections that have not settled yet, including results the predictor is
     * still persisting.
     */
    get inFlightRenderingTypeDetectionCount(): number {
        return this.#activeDetections.size;
    }

    /**
     * Waits for in-flight rendering type detections to settle, bounded by `timeoutMillis` (defaults to the
     * internal timeout).
     */
    async drainRenderingDetections({ timeoutMillis }: { timeoutMillis?: number } = {}): Promise<void> {
        if (this.#activeDetections.size === 0) {
            return;
        }

        const drained = (async () => {
            while (this.#activeDetections.size > 0) {
                await Promise.allSettled(Array.from(this.#activeDetections));
            }
        })();

        const millis = timeoutMillis ?? this.internalTimeoutMillis;

        // A caller opting out of the bound would otherwise get an immediate spurious timeout - `setTimeout`
        // clamps a non-finite delay to 1ms.
        if (!Number.isFinite(millis)) {
            await drained;
            return;
        }

        const abortTimer = new AbortController();

        try {
            const outcome = await Promise.race([
                drained.then(() => 'drained' as const),
                delay(millis, 'timedOut' as const, { signal: abortTimer.signal }).catch(() => 'aborted' as const),
            ]);

            if (outcome === 'timedOut') {
                this.log.warning(
                    `Timed out after ${millis / 1e3} seconds waiting for ${this.#activeDetections.size} rendering type detection(s) to settle - their results may be lost.`,
                );
            }
        } finally {
            abortTimer.abort();
        }
    }

    /**
     * Stops the crawler immediately, but not before rendering type detections already under way (and results
     * the predictor is still persisting) have settled - see
     * {@apilink AdaptivePlaywrightCrawler.drainRenderingDetections|`drainRenderingDetections()`}. Requests
     * that are still running are not waited for, unlike {@apilink BasicCrawler.stop|`stop()`}.
     */
    override async teardown() {
        // Called from outside `run()` - under `keepAlive`, say - the pool keeps dispatching until
        // `super.teardown()` aborts it, and a request starting during the drain would open a detection the
        // drain has already passed. Closing that first makes the drain a fence.
        this.#shutDown = true;
        await this.drainRenderingDetections();
        await super.teardown();
        // Mirrors the owned-only `initialize()` in `init()` - without this, the predictor we built keeps its
        // PERSIST_STATE listener registered after the crawl and never gets a final write.
        await this.#renderingTypePredictor.ifOwned((predictor) => predictor.teardown());
        await this.#browserCrawler.teardown();
    }

    override async destroy(): Promise<void> {
        await super.destroy();
        await this.#staticCrawler.destroy();
        await this.#browserCrawler.destroy();
    }
}

export function createAdaptivePlaywrightRouter<
    Context extends AdaptivePlaywrightCrawlerContext = AdaptivePlaywrightCrawlerContext,
    Routes extends Record<keyof Routes, Dictionary> = Record<string, GetUserDataFromRequest<Context['request']>>,
>(routes?: RouterRoutes<Context, Routes>): RouterHandler<Context, Routes>;
export function createAdaptivePlaywrightRouter<
    Context extends AdaptivePlaywrightCrawlerContext = AdaptivePlaywrightCrawlerContext,
    UserData extends Dictionary = GetUserDataFromRequest<Context['request']>,
>(routes?: RouterRoutes<Context, Record<string, UserData>>): RouterHandler<Context, Record<string, UserData>>;
export function createAdaptivePlaywrightRouter<
    Context extends AdaptivePlaywrightCrawlerContext = AdaptivePlaywrightCrawlerContext,
    const Schemas extends RouteSchemas = RouteSchemas,
>(schemas: Schemas): RouterHandler<Context, RoutesFromSchemas<Schemas>>;
export function createAdaptivePlaywrightRouter(routesOrSchemas?: any): any {
    return Router.create(routesOrSchemas);
}

/**
 * An opt-in {@apilink AdaptivePlaywrightCrawlerOptions.resultComparator|`resultComparator`} that considers two
 * request handler results equal only if *all* of their observable effects match - the pushed dataset items, the
 * enqueued requests, and the key-value store changes. This is stricter than the default comparator, which only
 * compares dataset items.
 *
 * **Beware:** enqueued URLs are compared exactly. The same page rendered in a browser and via plain HTTP often
 * yields links that differ only in tracking query parameters, for example:
 * - `https://sdk.apify.com/docs/guides/getting-started`
 * - `https://sdk.apify.com/docs/guides/getting-started?__hsfp=1136113150&__hssc=7591405.1.173549427712`
 *
 * Such links are treated as *different*, which will make the crawler favor browser rendering for those pages.
 *
 * **Example usage:**
 * ```ts
 * const crawler = new AdaptivePlaywrightCrawler({
 *     resultComparator: fullResultComparator,
 *     async requestHandler({ pushData, enqueueLinks }) {
 *         // ...
 *     },
 * });
 * ```
 */
export function fullResultComparator(resultA: StorageTransactionView, resultB: StorageTransactionView): boolean {
    return (
        isDeepStrictEqual(resultA.datasetItems, resultB.datasetItems) &&
        isDeepStrictEqual(resultA.enqueuedUrls, resultB.enqueuedUrls) &&
        isDeepStrictEqual(resultA.keyValueStoreChanges, resultB.keyValueStoreChanges)
    );
}
