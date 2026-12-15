import type { Dictionary, IHttpClient } from '@crawlee/types';
import { downloadListOfUrls } from '@crawlee/utils';
import { isAllowedUrlScheme, UNSUPPORTED_SCHEME_MESSAGE } from '@crawlee/utils/internal';
import { z } from 'zod';

import type { Configuration } from '../configuration.js';
import type { CrawleeLogger } from '../log.js';
import type { IProxyConfiguration } from '../proxy-configuration.js';
import { convertStateSync, RecoverableState } from '../recoverable-state.js';
import { type InternalSource, Request, type RequestOptions, type Source } from '../request.js';
import { createDeserialize, serializeArray } from '../serialization.js';
import { serviceLocator } from '../service-locator.js';
import { parseArgument, schemas, validators } from '../validators.js';
import { KeyValueStore } from './key-value-store.js';
import type { IRequestLoader, RequestLoaderStatus } from './request-loader.js';
import type { IRequestManager } from './request-manager.js';
import { purgeDefaultStorages } from './utils.js';

/** @internal */
export const STATE_PERSISTENCE_KEY = 'CRAWLEE_REQUEST_LIST_STATE';

/** @internal */
export const REQUESTS_PERSISTENCE_KEY = 'CRAWLEE_REQUEST_LIST_REQUESTS';

const CONTENT_TYPE_BINARY = 'application/octet-stream';

const persistedRequestListState = z.object({
    nextIndex: z.number().int().nonnegative(),
    nextUniqueKey: z.string().nullable(),
    inProgress: z.array(z.string()),
});

const requestListInternalState = z.object({
    /** Position of the next request to be processed. */
    nextIndex: z.number().int().nonnegative(),
    /** `uniqueKey`s of the requests being processed at the moment. */
    inProgress: z.set(z.string()),
});

/** The live crawling position of a {@apilink RequestList}, as kept by its {@apilink RecoverableState}. */
type RequestListInternalState = z.infer<typeof requestListInternalState>;

const requestListOptionsSchema = z.strictObject({
    sources: schemas.anyArray.optional(), // check only for array and not subtypes to avoid iteration over the whole thing
    sourcesFunction: schemas.anyFunction.optional(),
    persistStateKey: z.string().optional(),
    persistRequestsKey: z.string().optional(),
    state: persistedRequestListState.optional(),
    keepDuplicateUrls: z.boolean().default(false),
    proxyConfiguration: validators.proxyConfiguration.optional(),
    httpClient: schemas.httpClient.optional(),
});
const listNameSchema = z.string().nullish();
const openOptionsSchema = z.looseObject({});

/**
 * The conversion between the crawling position and its persisted record. Decoding also checks the record against
 * the loaded requests, which is why the codec is built per list.
 */
function buildRequestListStateCodec(list: {
    requests: readonly (Request | RequestOptions)[];
    indexOf: (uniqueKey: string) => number | undefined;
    log: CrawleeLogger;
}) {
    return z.codec(persistedRequestListState, requestListInternalState, {
        decode: (record, ctx) => {
            const { requests } = list;
            const { nextIndex, nextUniqueKey } = record;
            const inconsistent = (message: string) => {
                ctx.issues.push({ code: 'custom', message, input: record });
                return z.NEVER;
            };

            if (nextIndex > requests.length) {
                return inconsistent('The state object is not consistent with RequestList, too few requests loaded.');
            }
            if (nextIndex < requests.length && requests[nextIndex].uniqueKey !== nextUniqueKey) {
                return inconsistent(
                    'The state object is not consistent with RequestList the order of URLs seems to have changed.',
                );
            }

            const inProgress = new Set(record.inProgress);
            const deleteFromInProgress: string[] = [];
            for (const uniqueKey of inProgress) {
                const index = list.indexOf(uniqueKey);
                if (index === undefined) {
                    return inconsistent(
                        'The state object is not consistent with RequestList. Unknown uniqueKey is present in the state.',
                    );
                }
                if (index >= nextIndex) {
                    deleteFromInProgress.push(uniqueKey);
                }
            }

            // WORKAROUND:
            // It happened to some users that state object contained something like:
            // {
            //   "nextIndex": 11308,
            //   "nextUniqueKey": "https://www.anychart.com",
            //   "inProgress": {
            //      "https://www.ams360.com": true,
            //      ...
            //        "https://www.anychart.com": true,
            // }
            // Which then caused error "The request is not being processed (uniqueKey: https://www.anychart.com)"
            // As a workaround, we just remove all inProgress requests whose index >= nextIndex,
            // since they will be crawled again.
            if (deleteFromInProgress.length) {
                list.log.warning(
                    "RequestList's in-progress field is not consistent, skipping invalid in-progress entries",
                    { deleteFromInProgress },
                );
                for (const uniqueKey of deleteFromInProgress) {
                    inProgress.delete(uniqueKey);
                }
            }

            return { nextIndex, inProgress };
        },
        encode: ({ nextIndex, inProgress }) => ({
            nextIndex,
            nextUniqueKey: nextIndex < list.requests.length ? list.requests[nextIndex].uniqueKey! : null,
            inProgress: [...inProgress],
        }),
    });
}

export interface RequestListOptions {
    /**
     * An array of sources of URLs for the {@apilink RequestList}. It can be either an array of strings,
     * plain objects that define at least the `url` property, or an array of {@apilink Request} instances.
     *
     * **IMPORTANT:** The `sources` array will be consumed (left empty) after `RequestList` initializes.
     * This is a measure to prevent memory leaks in situations when millions of sources are
     * added.
     *
     * Additionally, the `requestsFromUrl` property may be used instead of `url`,
     * which will instruct `RequestList` to download the source URLs from a given remote location.
     * The URLs will be parsed from the received response.
     *
     * ```
     * [
     *     // A single URL
     *     'http://example.com/a/b',
     *
     *     // Modify Request options
     *     { method: PUT, 'https://example.com/put, payload: { foo: 'bar' }}
     *
     *     // Batch import of URLs from a file hosted on the web,
     *     // where the URLs should be requested using the HTTP POST request
     *     { method: 'POST', requestsFromUrl: 'http://example.com/urls.txt' },
     *
     *     // Batch import from remote file, using a specific regular expression to extract the URLs.
     *     { requestsFromUrl: 'http://example.com/urls.txt', regex: /https:\/\/example.com\/.+/ },
     *
     *     // Get list of URLs from a Google Sheets document. Just add "/gviz/tq?tqx=out:csv" to the Google Sheet URL.
     *     // For details, see https://help.apify.com/en/articles/2906022-scraping-a-list-of-urls-from-a-google-sheets-document
     *     { requestsFromUrl: 'https://docs.google.com/spreadsheets/d/1-2mUcRAiBbCTVA5KcpFdEYWflLMLp9DDU3iJutvES4w/gviz/tq?tqx=out:csv' }
     * ]
     * ```
     */
    sources?: RequestListSource[];

    /**
     * A function that will be called to get the sources for the `RequestList`, but only if `RequestList`
     * was not able to fetch their persisted version (see {@apilink RequestListOptions.persistRequestsKey}).
     * It must return an `Array` of {@apilink Request} or {@apilink RequestOptions}.
     *
     * This is very useful in a scenario when getting the sources is a resource intensive or time consuming
     * task, such as fetching URLs from multiple sitemaps or parsing URLs from large datasets. Using the
     * `sourcesFunction` in combination with `persistStateKey` and `persistRequestsKey` will allow you to
     * fetch and parse those URLs only once, saving valuable time when your crawler migrates or restarts.
     *
     * If both {@apilink RequestListOptions.sources} and {@apilink RequestListOptions.sourcesFunction} are provided,
     * the sources returned by the function will be added after the `sources`.
     *
     * **Example:**
     * ```javascript
     * // Let's say we want to scrape URLs extracted from sitemaps.
     *
     * const sourcesFunction = async () => {
     *     // With super large sitemaps, this operation could take very long
     *     // and big websites typically have multiple sitemaps.
     *     const sitemaps = await downloadHugeSitemaps();
     *     return parseUrlsFromSitemaps(sitemaps);
     * };
     *
     * // Sitemaps can change in real-time, so it's important to persist
     * // the URLs we collected. Otherwise we might lose our scraping
     * // state in case of an crawler migration / failure / time-out.
     * const requestList = await RequestList.open(null, [], {
     *     // The sourcesFunction is called now and the Requests are persisted.
     *     // If something goes wrong and we need to start again, RequestList
     *     // will load the persisted Requests from storage and will NOT
     *     // call the sourcesFunction again, saving time and resources.
     *     sourcesFunction,
     *     persistStateKey: 'state-key',
     *     persistRequestsKey: 'requests-key',
     * })
     * ```
     */
    sourcesFunction?: RequestListSourcesFunction;

    /**
     * Used to pass the proxy configuration for the `requestsFromUrl` objects.
     * Takes advantage of the internal address rotation and authentication process.
     * If undefined, the `requestsFromUrl` requests will be made without proxy.
     */
    proxyConfiguration?: IProxyConfiguration;

    /**
     * Identifies the key in the default key-value store under which `RequestList` periodically stores its
     * state (i.e. which URLs were crawled and which not).
     * If the crawler is restarted, `RequestList` will read the state
     * and continue where it left off.
     *
     * If `persistStateKey` is not set, `RequestList` will always start from the beginning,
     * and all the source URLs will be crawled again.
     */
    persistStateKey?: string;

    /**
     * Identifies the key in the default key-value store under which the `RequestList` persists its
     * Requests during the {@apilink RequestList.initialize} call.
     * This is necessary if `persistStateKey` is set and the source URLs might potentially change,
     * to ensure consistency of the source URLs and state object. However, it comes with some
     * storage and performance overheads.
     *
     * If `persistRequestsKey` is not set, {@apilink RequestList.initialize} will always fetch the sources
     * from their origin, check that they are consistent with the restored state (if any)
     * and throw an error if they are not.
     */
    persistRequestsKey?: string;

    /**
     * The state object that the `RequestList` will be initialized from.
     * It is in the form as returned by `RequestList.getState()`, such as follows:
     *
     * ```
     * {
     *     nextIndex: 5,
     *     nextUniqueKey: 'unique-key-5'
     *     inProgress: {
     *       'unique-key-1': true,
     *       'unique-key-4': true,
     *     },
     * }
     * ```
     *
     * Note that the preferred (and simpler) way to persist the state of crawling of the `RequestList`
     * is to use the `stateKeyPrefix` parameter instead. When both are set, a record persisted under
     * {@apilink RequestListOptions.persistStateKey} takes precedence over this option.
     */
    state?: RequestListState;

    /**
     * By default, `RequestList` will deduplicate the provided URLs. Default deduplication is based
     * on the `uniqueKey` property of passed source {@apilink Request} objects.
     *
     * If the property is not present, it is generated by normalizing the URL. If present, it is kept intact.
     * In any case, only one request per `uniqueKey` is added to the `RequestList` resulting in removal
     * of duplicate URLs / unique keys.
     *
     * Setting `keepDuplicateUrls` to `true` will append an additional identifier to the `uniqueKey`
     * of each request that does not already include a `uniqueKey`. Therefore, duplicate
     * URLs will be kept in the list. It does not protect the user from having duplicates in user set
     * `uniqueKey`s however. It is the user's responsibility to ensure uniqueness of their unique keys
     * if they wish to keep more than just a single copy in the `RequestList`.
     * @default false
     */
    keepDuplicateUrls?: boolean;

    /** @internal */
    configuration?: Configuration;

    /**
     * The HTTP client to be used to download `requestsFromUrl` URLs.
     *
     * If not specified the `RequestList` will use the default HTTP client.
     */
    httpClient?: IHttpClient;
}

/**
 * Represents a static list of URLs to crawl.
 * The URLs can be provided either in code or parsed from a text file hosted on the web.
 * `RequestList` is used by {@apilink BasicCrawler}, {@apilink CheerioCrawler}, {@apilink PuppeteerCrawler}
 * and {@apilink PlaywrightCrawler} as a source of URLs to crawl.
 *
 * Each URL is represented using an instance of the {@apilink Request} class.
 * The list can only contain unique URLs. More precisely, it can only contain `Request` instances
 * with distinct `uniqueKey` properties. By default, `uniqueKey` is generated from the URL, but it can also be overridden.
 * To add a single URL to the list multiple times, corresponding {@apilink Request} objects will need to have different
 * `uniqueKey` properties. You can use the `keepDuplicateUrls` option to do this for you when initializing the
 * `RequestList` from sources.
 *
 * `RequestList` doesn't have a public constructor, you need to create it with the asynchronous {@apilink RequestList.open} function. After
 * the request list is created, no more URLs can be added to it.
 * Unlike {@apilink RequestQueue}, `RequestList` is static but it can contain even millions of URLs.
 * > Note that `RequestList` can be used together with `RequestQueue` by the same crawler.
 * > In such cases, each request from `RequestList` is enqueued into `RequestQueue` first and then consumed from the latter.
 * > This is necessary to avoid the same URL being processed more than once (from the list first and then possibly from the queue).
 * > In practical terms, such a combination can be useful when there is a large number of initial URLs,
 * > but more URLs would be added dynamically by the crawler.
 *
 * `RequestList` has an internal state where it stores information about which requests were already handled
 * and which are in progress. The state may be automatically persisted to the default
 * {@apilink KeyValueStore} by setting the `persistStateKey` option so that if the Node.js process is restarted,
 * the crawling can continue where it left off. The automated persisting is launched upon receiving the `persistState`
 * event that is periodically emitted by {@apilink EventManager}.
 *
 * The internal state is closely tied to the provided sources (URLs). If the sources change on crawler restart, the state will become corrupted and
 * `RequestList` will raise an exception. This typically happens when the sources is a list of URLs downloaded from the web.
 * In such case, use the `persistRequestsKey` option in conjunction with `persistStateKey`,
 * to make the `RequestList` store the initial sources to the default key-value store and load them after restart,
 * which will prevent any issues that a live list of URLs might cause.
 *
 * **Basic usage:**
 * ```javascript
 * const requestList = await RequestList.open('my-request-list', [
 *     'http://www.example.com/page-1',
 *     { url: 'http://www.example.com/page-2', method: 'POST', userData: { foo: 'bar' }},
 *     { requestsFromUrl: 'http://www.example.com/my-url-list.txt', userData: { isFromUrl: true } },
 * ]);
 * ```
 *
 * **Advanced usage:**
 * ```javascript
 * const requestList = await RequestList.open(null, [
 *     // Separate requests
 *     { url: 'http://www.example.com/page-1', method: 'GET', headers: { ... } },
 *     { url: 'http://www.example.com/page-2', userData: { foo: 'bar' }},
 *
 *     // Bulk load of URLs from file `http://www.example.com/my-url-list.txt`
 *     // Note that all URLs must start with http:// or https://
 *     { requestsFromUrl: 'http://www.example.com/my-url-list.txt', userData: { isFromUrl: true } },
 * ], {
 *     // Persist the state to avoid re-crawling which can lead to data duplications.
 *     // Keep in mind that the sources have to be immutable or this will throw an error.
 *     persistStateKey: 'my-state',
 * });
 * ```
 * @category Sources
 */
export class RequestList implements IRequestLoader {
    #log: CrawleeLogger = serviceLocator.getLogger().child({ prefix: 'RequestList' });

    /**
     * Array of all requests from all sources, in the order as they appeared in sources.
     * All requests in the array have distinct uniqueKey!
     * @internal
     */
    readonly requests: (Request | RequestOptions)[] = [];

    /** Dictionary, key is Request.uniqueKey, value is corresponding index in the requests array. */
    #uniqueKeyToIndex: Record<string, number> = {};

    /**
     * The crawling position, kept in a {@apilink RecoverableState} that handles the loading, validation and
     * periodic persistence of the record under `persistStateKey`.
     */
    readonly #state: RecoverableState<RequestListInternalState, RequestListState>;
    readonly #stateCodec: ReturnType<typeof buildRequestListStateCodec>;

    /**
     * Set of `uniqueKey`s of requests that were returned by fetchNextRequest().
     * @internal
     */
    get inProgress(): Set<string> {
        return this.#state.currentValue.inProgress;
    }

    /**
     * `uniqueKey`s of requests that were in progress when the state was last persisted and thus need to be
     * re-crawled after a restart. They are served before advancing through the rest of the sources.
     * @internal
     */
    #requestsToRetry: string[] = [];

    /**
     * Starts as false because we don't know yet and sources might change in the meantime (eg. download from live list).
     * @internal
     */
    areRequestsPersisted = false;

    #isLoading = false;
    #isInitialized = false;
    #persistStateKey?: string;
    #persistRequestsKey?: string;
    #store?: KeyValueStore;
    #keepDuplicateUrls: boolean;
    #sources: RequestListSource[];
    #sourcesFunction?: RequestListSourcesFunction;
    #proxyConfiguration?: IProxyConfiguration;
    #httpClient?: IHttpClient;

    /**
     * To create new instance of `RequestList` we need to use `RequestList.open()` factory method.
     * @param options All `RequestList` configuration options
     * @internal
     */
    private constructor(options: RequestListOptions = {}) {
        const {
            sources,
            sourcesFunction,
            persistStateKey,
            persistRequestsKey,
            state,
            proxyConfiguration,
            keepDuplicateUrls,
            httpClient,
        } = parseArgument(options, requestListOptionsSchema);

        if (!(sources || sourcesFunction)) {
            throw new Error('At least one of "sources" or "sourcesFunction" must be provided.');
        }

        this.#persistStateKey = persistStateKey;
        this.#persistRequestsKey = persistRequestsKey;
        this.#httpClient = httpClient;

        this.#stateCodec = buildRequestListStateCodec({
            requests: this.requests,
            indexOf: (uniqueKey) => {
                const index = this.#uniqueKeyToIndex[uniqueKey];
                return typeof index === 'number' ? index : undefined;
            },
            log: this.#log,
        });

        const stateKey = this.#persistStateKey ?? STATE_PERSISTENCE_KEY;
        this.#state = new RecoverableState({
            // The `state` option is where the list starts when there is no persisted record to restore. The factory
            // runs on `initialize()`, once the requests it is validated against are loaded.
            defaultState: () =>
                state
                    ? convertStateSync(this.#stateCodec, state, stateKey)
                    : { nextIndex: 0, inProgress: new Set<string>() },
            persistStateKey: stateKey,
            persistenceEnabled: !!this.#persistStateKey,
            logger: this.#log,
            // The codec validates in the decode direction, so it is a Standard Schema as-is; encoding needs a call.
            deserialize: this.#stateCodec,
            serialize: (internalState) => this.#stateCodec.encode(internalState),
        });

        // If this option is set then all requests will get a pre-generated unique ID and duplicate URLs will be kept in the list.
        this.#keepDuplicateUrls = keepDuplicateUrls;

        // Will be empty after initialization to save memory.
        this.#sources = sources ? [...sources] : [];
        this.#sourcesFunction = sourcesFunction;

        // The proxy configuration used for `requestsFromUrl` requests.
        this.#proxyConfiguration = proxyConfiguration;
    }

    /**
     * Loads all remote sources of URLs and potentially starts periodic state persistence.
     * This function must be called before you can start using the instance in a meaningful way.
     */
    async #initialize(): Promise<this> {
        if (this.#isLoading) {
            throw new Error('RequestList sources are already loading or were loaded.');
        }

        this.#isLoading = true;
        await purgeDefaultStorages({ onlyPurgeOnce: true });

        let persistedRequests: Buffer | undefined;
        if (this.#persistRequestsKey) {
            persistedRequests = await this.#getPersistedState(this.#persistRequestsKey);
            if (persistedRequests)
                this.#log.debug('Loaded requests from key value store using the persistRequestsKey.');
        }

        // Add persisted requests / new sources in a memory efficient way because with very
        // large lists, we were running out of memory.
        if (persistedRequests) {
            await this.#addPersistedRequests(persistedRequests);
        } else {
            await this.#addRequestsFromSources();
        }

        // Restores the crawling position - the requests have to be loaded first, as the record is validated
        // against them. Also starts the periodic state persistence when `persistStateKey` is set.
        await this.#state.initialize();
        // All in-progress requests were interrupted and need to be re-crawled.
        this.#requestsToRetry = [...this.inProgress];
        this.#isInitialized = true;
        if (this.#persistRequestsKey && !this.areRequestsPersisted) await this.#persistRequests();

        return this;
    }

    /**
     * Adds previously persisted Requests, as retrieved from the key-value store.
     * This needs to be done in a memory efficient way. We should update the input
     * to a Stream once apify-client supports streams.
     */
    async #addPersistedRequests(persistedRequests: Buffer): Promise<void> {
        // We don't need the sources so we purge them to
        // prevent them from hanging in memory.
        for (let i = 0; i < this.#sources.length; i++) {
            // oxlint-disable-next-line typescript/no-array-delete -- intentional, drop the slot so V8 can collect the object
            delete this.#sources[i];
        }
        this.#sources = [];

        this.areRequestsPersisted = true;
        const requestStream = createDeserialize(persistedRequests);
        for await (const request of requestStream) {
            this.#addRequest(request);
        }
    }

    /**
     * Add Requests from both options.sources and options.sourcesFunction.
     * This function is called only when persisted sources were not loaded.
     * We need to avoid keeping both sources and requests in memory
     * to reduce memory footprint with very large sources.
     */
    async #addRequestsFromSources(): Promise<void> {
        // We'll load all sources in sequence to ensure that they get loaded in the right order.
        const sourcesCount = this.#sources.length;
        for (let i = 0; i < sourcesCount; i++) {
            const source = this.#sources[i];
            // Using delete here to drop the original object ASAP to free memory
            // .pop would reverse the array and .shift is SLOW.
            // oxlint-disable-next-line typescript/no-array-delete
            delete this.#sources[i];

            if (typeof source === 'object' && (source as Dictionary).requestsFromUrl) {
                const fetchedRequests = await this.#fetchRequestsFromUrl(source as InternalSource);
                await this.#addFetchedRequests(source as InternalSource, fetchedRequests);
            } else {
                this.#addRequest(source);
            }
        }

        // Drop the original array full of empty indexes.
        this.#sources = [];

        if (this.#sourcesFunction) {
            try {
                const sourcesFromFunction = await this.#sourcesFunction();
                const sourcesFromFunctionCount = sourcesFromFunction.length;
                for (let i = 0; i < sourcesFromFunctionCount; i++) {
                    const source = sourcesFromFunction[i];
                    // oxlint-disable-next-line typescript/no-array-delete -- intentional, drop the slot so V8 can collect the object
                    delete sourcesFromFunction[i];
                    this.#addRequest(source);
                }

                sourcesFromFunction.length = 0;
            } catch (e) {
                const err = e as Error;
                throw new Error(`Loading requests with sourcesFunction failed.\nCause: ${err.message}`);
            }
        }
    }

    /**
     * @inheritDoc
     */
    async persistState(): Promise<void> {
        if (!this.#persistStateKey) {
            throw new Error('Cannot persist state. options.persistStateKey is not set.');
        }
        try {
            await this.#state.persistState();
        } catch (e) {
            const err = e as Error;
            this.#log.exception(err, 'Attempted to persist state, but failed.');
        }
    }

    /**
     * Removes the `PERSIST_STATE` event listener registered during initialization and persists
     * the current state one last time. Call this when you are done with the `RequestList` to avoid
     * leaking the listener (and the requests it retains) on the shared event manager.
     */
    async teardown(): Promise<void> {
        await this.#state.teardown();
    }

    /**
     * Unlike persistState(), this is used only internally, since the sources
     * are automatically persisted at RequestList initialization (if the persistRequestsKey is set),
     * but there's no reason to persist it again afterwards, because RequestList is immutable.
     */
    async #persistRequests(): Promise<void> {
        const serializedRequests = await serializeArray(this.requests);
        this.#store ??= await KeyValueStore.open();
        await this.#store.setValue(this.#persistRequestsKey!, serializedRequests, { contentType: CONTENT_TYPE_BINARY });
        this.areRequestsPersisted = true;
    }

    /**
     * Returns an object representing the internal state of the `RequestList` instance.
     * Note that the object's fields can change in future releases.
     */
    getState(): RequestListState {
        this.#ensureIsInitialized();

        return this.#stateCodec.encode(this.#state.currentValue);
    }

    /**
     * @inheritDoc
     */
    async checkReadiness(): Promise<RequestLoaderStatus> {
        this.#ensureIsInitialized();

        if (this.#requestsToRetry.length > 0 || this.#state.currentValue.nextIndex < this.requests.length) {
            return { status: 'ready' };
        }

        // `#requestsToRetry` is a subset of `inProgress`, so nothing in progress means nothing left to re-serve.
        return this.inProgress.size === 0 ? { status: 'finished' } : { status: 'waiting' };
    }

    /**
     * @inheritDoc
     */
    async fetchNextRequest(): Promise<Request | null> {
        this.#ensureIsInitialized();

        // First re-serve any requests that were interrupted before the last state persist.
        const uniqueKey = this.#requestsToRetry.shift();
        if (uniqueKey) {
            const index = this.#uniqueKeyToIndex[uniqueKey];
            return this.#ensureRequest(this.requests[index], index);
        }

        // Otherwise return next request.
        const state = this.#state.currentValue;
        if (state.nextIndex < this.requests.length) {
            const index = state.nextIndex;
            const request = this.requests[index];
            state.inProgress.add(request.uniqueKey!);
            state.nextIndex++;
            return this.#ensureRequest(request, index);
        }

        return null;
    }

    /**
     * @inheritDoc
     */
    async *[Symbol.asyncIterator]() {
        while (true) {
            const req = await this.fetchNextRequest();
            if (!req) break;
            yield req;
        }
    }

    #ensureRequest(requestLike: Request | RequestOptions, index: number): Request {
        if (requestLike instanceof Request) {
            return requestLike;
        }

        this.requests[index] = new Request(requestLike);
        return this.requests[index] as Request;
    }

    /**
     * @inheritDoc
     */
    async markRequestAsHandled(request: Request): Promise<void> {
        const { uniqueKey } = request;

        this.#ensureUniqueKeyValid(uniqueKey);
        this.#ensureInProgress(uniqueKey);
        this.#ensureIsInitialized();

        this.inProgress.delete(uniqueKey);
    }

    /**
     * Adds all fetched requests from a URL from a remote resource.
     */
    async #addFetchedRequests(source: InternalSource, fetchedRequests: RequestOptions[]) {
        const { requestsFromUrl, regex } = source;
        const originalLength = this.requests.length;

        fetchedRequests.forEach((request) => this.#addRequest(request));

        const fetchedCount = fetchedRequests.length;
        const importedCount = this.requests.length - originalLength;

        this.#log.info('Fetched and loaded Requests from a remote resource.', {
            requestsFromUrl,
            regex,
            fetchedCount,
            importedCount,
            duplicateCount: fetchedCount - importedCount,
            sample: JSON.stringify(fetchedRequests.slice(0, 5)),
        });
    }

    async #getPersistedState<T>(key: string): Promise<T> {
        this.#store ??= await KeyValueStore.open();
        const state = await this.#store.getValue<T>(key);

        return state!;
    }

    /**
     * Fetches URLs from requestsFromUrl and returns them in format of list of requests
     */
    async #fetchRequestsFromUrl(source: InternalSource): Promise<RequestOptions[]> {
        const { requestsFromUrl, regex, ...sharedOpts } = source;

        // Download remote resource and parse URLs.
        let urlsArr;
        try {
            urlsArr = await this.#downloadListOfUrls({
                url: requestsFromUrl,
                urlRegExp: regex,
                proxyUrl: (await this.#proxyConfiguration?.newProxyInfo())?.url,
            });
        } catch (err) {
            throw new Error(`Cannot fetch a request list from ${requestsFromUrl}: ${err}`);
        }

        // Skip if resource contained no URLs.
        if (!urlsArr.length) {
            this.#log.warning('The fetched list contains no valid URLs.', { requestsFromUrl, regex });
            return [];
        }

        return urlsArr.map((url) => ({ url, ...sharedOpts }));
    }

    /**
     * Adds given request.
     * If the `source` parameter is a string or plain object and not an instance
     * of a `Request`, then the function creates a `Request` instance.
     */
    #addRequest(source: RequestListSource) {
        let request: Request | RequestOptions;
        const type = typeof source;

        if (type === 'string') {
            request = { url: source as string };
        } else if (source instanceof Request) {
            request = source;
        } else if (source && type === 'object') {
            request = source as RequestOptions;
        } else {
            throw new Error(`Cannot create Request from type: ${type}`);
        }

        if (!isAllowedUrlScheme(request.url)) {
            this.#log.warning(`Skipping request list source '${request.url}': ${UNSUPPORTED_SCHEME_MESSAGE}.`);
            return;
        }

        const hasUniqueKey = Reflect.has(Object(source), 'uniqueKey');
        request.uniqueKey ??= Request.computeUniqueKey(request as any);

        // Add index to uniqueKey if duplicates are to be kept
        if (this.#keepDuplicateUrls && !hasUniqueKey) {
            request.uniqueKey += `-${this.requests.length}`;
        }

        const { uniqueKey } = request;
        this.#ensureUniqueKeyValid(uniqueKey);

        // Skip requests with duplicate uniqueKey
        if (!Object.hasOwn(this.#uniqueKeyToIndex, uniqueKey)) {
            this.#uniqueKeyToIndex[uniqueKey] = this.requests.length;
            this.requests.push(request);
        } else if (this.#keepDuplicateUrls) {
            this.#log.warning(
                `Duplicate uniqueKey: ${uniqueKey} found while the keepDuplicateUrls option was set. Check your sources' unique keys.`,
            );
        }
    }

    /**
     * Helper function that validates unique key.
     * Throws an error if uniqueKey is not a non-empty string.
     */
    #ensureUniqueKeyValid(uniqueKey: string): void {
        if (typeof uniqueKey !== 'string' || !uniqueKey) {
            throw new Error("Request object's uniqueKey must be a non-empty string");
        }
    }

    /**
     * Checks that a request is currently being processed and throws an error if not.
     */
    #ensureInProgress(uniqueKey: string): void {
        if (!this.inProgress.has(uniqueKey)) {
            throw new Error(`The request is not being processed (uniqueKey: ${uniqueKey})`);
        }
    }

    /**
     * Throws an error if request list wasn't initialized.
     */
    #ensureIsInitialized(): void {
        if (!this.#isInitialized) {
            throw new Error(
                'RequestList is not initialized; you must call "await requestList.initialize()" before using it!',
            );
        }
    }

    /**
     * Returns the total number of unique requests present in the `RequestList`.
     */
    async getTotalCount(): Promise<number> {
        this.#ensureIsInitialized();

        return this.requests.length;
    }

    /**
     * Returns the number of pending requests in the `RequestList`.
     */
    async getPendingCount(): Promise<number> {
        this.#ensureIsInitialized();

        return this.requests.length - (this.#state.currentValue.nextIndex - this.inProgress.size);
    }

    /**
     * Combines this list with a request manager (a {@apilink RequestQueue} by default) into a
     * {@apilink RequestManagerTandem}, allowing requests to be added and reclaimed while still
     * being read from this list first.
     */
    async toTandem(requestManager?: IRequestManager): Promise<IRequestManager> {
        // Import here to avoid circular imports.
        const { RequestManagerTandem } = await import('./request-manager-tandem.js');
        const { RequestQueue } = await import('./request-queue.js');

        return new RequestManagerTandem(this, requestManager ?? (await RequestQueue.open()));
    }

    /**
     * @inheritDoc
     */
    async getHandledCount(): Promise<number> {
        this.#ensureIsInitialized();

        return this.#state.currentValue.nextIndex - this.inProgress.size;
    }

    /**
     * Opens a request list and returns a promise resolving to an instance
     * of the {@apilink RequestList} class that is already initialized.
     *
     * {@apilink RequestList} represents a list of URLs to crawl, which is always stored in memory.
     * To enable picking up where left off after a process restart, the request list sources
     * are persisted to the key-value store at initialization of the list. Then, while crawling,
     * a small state object is regularly persisted to keep track of the crawling status.
     *
     * For more details and code examples, see the {@apilink RequestList} class.
     *
     * **Example usage:**
     *
     * ```javascript
     * const sources = [
     *     'https://www.example.com',
     *     'https://www.google.com',
     *     'https://www.bing.com'
     * ];
     *
     * const requestList = await RequestList.open('my-name', sources);
     * ```
     *
     * @param listNameOrOptions
     *   Name of the request list to be opened, or the options object. Setting a name enables the `RequestList`'s
     *   state to be persisted in the key-value store. This is useful in case of a restart or migration. Since `RequestList`
     *   is only stored in memory, a restart or migration wipes it clean. Setting a name will enable the `RequestList`'s
     *   state to survive those situations and continue where it left off.
     *
     *   The name will be used as a suffix in key-value store, producing keys such as `CRAWLEE_REQUEST_LIST_STATE_NAME`
     *   and `CRAWLEE_REQUEST_LIST_REQUESTS_NAME`.
     *
     *   If `null`, the list will not be persisted and will only be stored in memory. Process restart
     *   will then cause the list to be crawled again from the beginning. We suggest always using a name.
     * @param [sources]
     *  An array of sources of URLs for the {@apilink RequestList}. It can be either an array of strings,
     *  plain objects that define at least the `url` property, or an array of {@apilink Request} instances.
     *
     *  **IMPORTANT:** The `sources` array will be consumed (left empty) after {@apilink RequestList} initializes.
     *  This is a measure to prevent memory leaks in situations when millions of sources are
     *  added.
     *
     *  Additionally, the `requestsFromUrl` property may be used instead of `url`,
     *  which will instruct {@apilink RequestList} to download the source URLs from a given remote location.
     *  The URLs will be parsed from the received response. In this case you can limit the URLs
     *  using `regex` parameter containing regular expression pattern for URLs to be included.
     *
     *  For details, see the {@apilink RequestListOptions.sources}
     * @param [options]
     *   The {@apilink RequestList} options. Note that the `listName` parameter supersedes
     *   the {@apilink RequestListOptions.persistStateKey} and {@apilink RequestListOptions.persistRequestsKey}
     *   options and the `sources` parameter supersedes the {@apilink RequestListOptions.sources} option.
     */
    static async open(
        listNameOrOptions: string | null | RequestListOptions,
        sources?: RequestListSource[],
        options: RequestListOptions = {},
    ): Promise<RequestList> {
        if (listNameOrOptions != null && typeof listNameOrOptions === 'object') {
            options = { ...listNameOrOptions, ...options };
            const rl = new RequestList(options);
            await rl.#initialize();

            return rl;
        }

        const listName = listNameOrOptions;

        parseArgument(listName, listNameSchema);
        parseArgument(sources, schemas.anyArray);
        parseArgument(options, openOptionsSchema);

        const rl = new RequestList({
            ...options,
            persistStateKey: listName ? `${STATE_PERSISTENCE_KEY}_${listName}` : options.persistStateKey,
            persistRequestsKey: listName ? `${REQUESTS_PERSISTENCE_KEY}_${listName}` : options.persistRequestsKey,
            sources: sources ?? options.sources,
        });
        await rl.#initialize();

        return rl;
    }

    /**
     * @internal wraps public utility for mocking purposes
     */
    async #downloadListOfUrls(options: { url: string; urlRegExp?: RegExp; proxyUrl?: string }): Promise<string[]> {
        return downloadListOfUrls({
            ...options,
            httpClient: this.#httpClient,
        });
    }
}

/**
 * Represents state of a {@apilink RequestList}. It can be used to resume a {@apilink RequestList} which has been previously processed.
 * You can obtain the state by calling {@apilink RequestList.getState} and receive an object with
 * the following structure:
 *
 * ```
 * {
 *     nextIndex: 5,
 *     nextUniqueKey: 'unique-key-5'
 *     inProgress: {
 *         'unique-key-1': true,
 *         'unique-key-4': true
 *     },
 * }
 * ```
 */
export interface RequestListState {
    /** Position of the next request to be processed. */
    nextIndex: number;

    /** Key of the next request to be processed. */
    nextUniqueKey: string | null;

    /** Array of request keys representing those that being processed at the moment. */
    inProgress: string[];
}

export type RequestListSource = string | Source;
export type RequestListSourcesFunction = () => Promise<RequestListSource[]>;
