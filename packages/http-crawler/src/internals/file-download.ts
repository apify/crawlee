import type {
    BasicCrawlerOptions,
    CleanupRegistrar,
    CrawlingContext,
    CrawlingRequest,
    LoadedRequest,
} from '@crawlee/basic';
import { BasicCrawler, ContextPipeline, RequestThrottledError, SessionError } from '@crawlee/basic';
import { ResponseWithUrl } from '@crawlee/http-client';
import type { Dictionary } from '@crawlee/types';
import { parseArgument } from '@crawlee/utils/internal';
import { z } from 'zod';

import type {
    ErrorHandler,
    GetUserDataFromRequest,
    RequestHandler,
    RouterHandler,
    RouterRoutes,
    RouteSchemas,
    RoutesFromSchemas,
} from '../index.js';
import { Router } from '../index.js';
import { parseContentTypeFromResponse } from './utils.js';

export type FileDownloadErrorHandler<
    UserData extends Dictionary = any, // with default to Dictionary we cant use a typed router in untyped crawler
    ContextExtension = Dictionary<never>,
> = ErrorHandler<CrawlingContext, FileDownloadCrawlingContext<UserData> & ContextExtension>;

export interface FileDownloadCrawlingContext<
    UserData extends Dictionary = any, // with default to Dictionary we cant use a typed router in untyped crawler
> extends CrawlingContext<UserData> {
    request: LoadedRequest<CrawlingRequest<UserData>>;
    response: Response;
    contentType: { type: string; encoding: BufferEncoding };
}

export type FileDownloadRequestHandler<
    UserData extends Dictionary = any, // with default to Dictionary we cant use a typed router in untyped crawler
> = RequestHandler<FileDownloadCrawlingContext<UserData>>;

export interface FileDownloadOptions extends Omit<
    BasicCrawlerOptions<FileDownloadCrawlingContext>,
    'contextPipelineBuilder'
> {
    /**
     * If set to `true`, TLS/SSL certificate errors are ignored. Forwarded to the HTTP client as
     * {@apilink SendRequestOptions.ignoreTlsErrors|`ignoreTlsErrors`} on every download, so custom
     * {@apilink BaseHttpClient} implementations should honor that flag (the built-in impit and got-scraping
     * clients do; the native fetch fallback cannot disable TLS verification and warns instead).
     *
     * Certificates are verified by default. Sessions whose proxy is a MITM proxy
     * (`session.proxyInfo.ignoreTlsErrors`) skip verification regardless of this option.
     *
     * @default false
     */
    ignoreTlsErrors?: boolean;
}

/**
 * Provides a framework for downloading files in parallel using plain HTTP requests. The URLs to download are fed either from a static list of URLs or they can be added on the fly from another crawler.
 *
 * Since `FileDownload` uses raw HTTP requests to download the files, it is very fast and bandwidth-efficient.
 * However, it doesn't parse the content - if you need to e.g. extract data from the downloaded files,
 * you might need to use {@apilink CheerioCrawler}, {@apilink PuppeteerCrawler} or {@apilink PlaywrightCrawler} instead.
 *
 * `FileDownload` downloads each URL using a plain HTTP request and then invokes the user-provided {@apilink BasicCrawlerOptions.requestHandler} where the user can specify what to do with the downloaded data.
 *
 * The source URLs are represented using {@apilink Request} objects that are fed from the {@apilink IRequestManager|request manager} provided via the {@apilink BasicCrawlerOptions.requestManager|`requestManager`} constructor option (a {@apilink RequestQueue} is itself a request manager). To read from a read-only source such as a {@apilink RequestList} while still being able to enqueue new requests, combine it with a queue into a {@apilink RequestManagerTandem} via {@apilink IRequestLoader.toTandem|`requestLoader.toTandem()`} and pass the result as `requestManager`.
 *
 * > The {@apilink BasicCrawlerOptions.requestList|`requestList`} and {@apilink BasicCrawlerOptions.requestQueue|`requestQueue`} options are deprecated; they are still accepted and folded into a single `requestManager` for back-compat.
 *
 * The crawler finishes when there are no more {@apilink Request} objects to crawl.
 *
 * New requests are only dispatched when there is enough free CPU and memory available, as judged by the crawler's {@apilink ConcurrencySystem}. Concurrency is tuned via the `minConcurrency`, `maxConcurrency` and `maxRequestsPerMinute` options of the `FileDownload` constructor, or, for finer control, by injecting a pre-configured {@apilink ConcurrencySystem|`concurrencySystem`}.
 *
 * ## Example usage
 *
 * ```ts
 * const crawler = new FileDownload({
 *     async requestHandler({ response, request }) {
 *         await writeFile(request.url.replace(/[^a-z0-9\.]/gi, '_'), Buffer.from(await response.arrayBuffer()));
 *     },
 * });
 *
 * await crawler.run([
 *     'http://www.example.com/document.pdf',
 *     'http://www.example.com/sound.mp3',
 *     'http://www.example.com/video.mkv',
 * ]);
 * ```
 */
export class FileDownload extends BasicCrawler<FileDownloadCrawlingContext> {
    #ignoreTlsErrors: boolean;

    /**
     * @internal
     */
    protected static override optionsShape = {
        ...BasicCrawler.optionsShape,

        ignoreTlsErrors: z.boolean().default(false),
    };

    /** @internal */
    protected static optionsSchema = z.strictObject(FileDownload.optionsShape);

    // TODO hooks
    constructor(options: FileDownloadOptions = {}) {
        const { ignoreTlsErrors, ...basicCrawlerOptions } = parseArgument(
            options,
            FileDownload.optionsSchema,
            'FileDownloadOptions',
        );

        super({
            ...basicCrawlerOptions,
            contextPipelineBuilder: () => this.#buildContextPipeline(),
        });

        this.#ignoreTlsErrors = ignoreTlsErrors;
    }

    #buildContextPipeline(): ContextPipeline<CrawlingContext, FileDownloadCrawlingContext> {
        return ContextPipeline.create<CrawlingContext>()
            .compose(this.#initiateDownload.bind(this))
            .compose(this.#checkStatusCode.bind(this));
    }

    async #initiateDownload(context: CrawlingContext, onCleanup: CleanupRegistrar) {
        // Ends the download when the request fails. Passing a signal also keeps `ImpitHttpClient` from applying
        // impit's 30 s timeout to the whole download.
        const downloadAbortController = new AbortController();

        const response = await this.httpClient.sendRequest(context.request.intoFetchAPIRequest(), {
            session: context.session,
            ignoreTlsErrors: this.#ignoreTlsErrors,
            signal: downloadAbortController.signal,
        });

        const { type, charset: encoding } = parseContentTypeFromResponse(response);

        context.request.loadedUrl = response.url;

        const { response: trackedResponse, bodyDrained, stop } = trackBodyConsumption(response);

        onCleanup(async (error) => {
            // Aborting a body that nobody started to read can leave the connection of `ImpitHttpClient` open,
            // so that one is cancelled below instead.
            if (error !== undefined && (trackedResponse.bodyUsed || trackedResponse.body?.locked)) {
                // Nobody is going to read the rest of the body. The pipe feeding it can be stuck on a write that
                // only a reader would complete, and aborting the download does not release it, so error the
                // passthrough too.
                stop(error);
                downloadAbortController.abort();
            } else if (!trackedResponse.bodyUsed) {
                // Nobody consumed the body — cancel it so the
                // underlying connection can be released.
                await trackedResponse.body?.cancel();
            }

            await bodyDrained;
        });

        return {
            request: context.request as LoadedRequest<CrawlingRequest>,
            response: trackedResponse,
            contentType: { type, encoding },
        };
    }

    // A separate step, so that `response` is already on the context the error handlers get.
    async #checkStatusCode({ request, response }: FileDownloadCrawlingContext): Promise<{}> {
        const { status } = response;

        if (status === 429 && this.recordDomainRateLimit(request.url, response.headers.get('retry-after'))) {
            throw new RequestThrottledError(`${request.url} responded with 429.`);
        }

        if (this.isErrorStatusCode(status)) {
            throw new Error(`${status} - Error status code received.`);
        }

        // Not `throwOnBlockedRequest()`, which leaves blocked statuses to a content check with `retryOnBlocked`.
        if (this.blockedStatusCodes.has(status)) {
            throw new SessionError(`Request blocked - received ${status} status code.`);
        }

        return {};
    }
}

/**
 * Wraps a Response so that we can track when the body stream has been fully
 * consumed (or errored). Pipes the original body through a TransformStream;
 * the readable side becomes the new Response body, and `pipeTo` gives us a
 * promise that resolves once the body is fully read or cancelled. `stop` errors
 * the passthrough even while it is locked by a reader, which also cancels the
 * original body.
 */
function trackBodyConsumption(response: Response): {
    response: ResponseWithUrl;
    bodyDrained: Promise<void>;
    stop: (reason: unknown) => void;
} {
    if (!response.body) {
        return { response, bodyDrained: Promise.resolve(), stop: () => {} };
    }

    let passthroughController!: TransformStreamDefaultController;
    const passthrough = new TransformStream({
        start: (controller) => {
            passthroughController = controller;
        },
    });
    const bodyDrained = response.body.pipeTo(passthrough.writable).catch(() => {});

    const trackedResponse = new ResponseWithUrl(passthrough.readable, {
        headers: response.headers,
        status: response.status,
        statusText: response.statusText,
        url: response.url,
    });

    return { response: trackedResponse, bodyDrained, stop: (reason) => passthroughController.error(reason) };
}

/**
 * Creates new {@apilink Router} instance that works based on request labels.
 * This instance can then serve as a `requestHandler` of your {@apilink FileDownload}.
 * Defaults to the {@apilink FileDownloadCrawlingContext}.
 *
 * > Serves as a shortcut for using `Router.create<FileDownloadCrawlingContext>()`.
 *
 * ```ts
 * import { FileDownload, createFileRouter } from 'crawlee';
 *
 * const router = createFileRouter();
 * router.addHandler('label-a', async (ctx) => {
 *    ctx.log.info('...');
 * });
 * router.addDefaultHandler(async (ctx) => {
 *    ctx.log.info('...');
 * });
 *
 * const crawler = new FileDownload({
 *     requestHandler: router,
 * });
 * await crawler.run();
 * ```
 */
export function createFileRouter<
    Context extends FileDownloadCrawlingContext = FileDownloadCrawlingContext,
    Routes extends Record<keyof Routes, Dictionary> = Record<string, GetUserDataFromRequest<Context['request']>>,
>(routes?: RouterRoutes<Context, Routes>): RouterHandler<Context, Routes>;
export function createFileRouter<
    Context extends FileDownloadCrawlingContext = FileDownloadCrawlingContext,
    UserData extends Dictionary = GetUserDataFromRequest<Context['request']>,
>(routes?: RouterRoutes<Context, Record<string, UserData>>): RouterHandler<Context, Record<string, UserData>>;
export function createFileRouter<
    Context extends FileDownloadCrawlingContext = FileDownloadCrawlingContext,
    const Schemas extends RouteSchemas = RouteSchemas,
>(schemas: Schemas): RouterHandler<Context, RoutesFromSchemas<Schemas>>;
export function createFileRouter(routesOrSchemas?: any): any {
    return Router.create(routesOrSchemas);
}
