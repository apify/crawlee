/**
 * A bounded cache for `uniqueKey`-based request deduplication.
 *
 * `RequestProvider.requestCache` only remembers the first batch of requests, so repeated
 * `addRequestsBatched()` calls with overlapping URLs re-submit already-enqueued requests
 * (https://github.com/apify/crawlee/issues/3120). This is a separate, cheaper cache we can populate on
 * every batch, storing the server-assigned `requestId` for each cache key. It holds at most `size`
 * entries and its memory follows what it holds. Keys live in two generations: once the current one
 * reaches `size / 2` entries it becomes the previous one, and the generation before that is dropped
 * whole. A dropped key just causes a cache miss (a harmless re-submission) but never a false hit — so
 * a genuinely new request is never dropped.
 *
 * @internal
 */
export class RequestDeduplicationCache {
    #current = new Map<string, string>();
    #previous = new Map<string, string>();
    readonly #generationSize: number;

    // The limit is the same for every queue, so it's a fixed default rather than a per-consumer option.
    constructor(size = 1_000_000) {
        this.#generationSize = Math.ceil(size / 2);
    }

    get(cacheKey: string): string | null {
        return this.#current.get(cacheKey) ?? this.#previous.get(cacheKey) ?? null;
    }

    add(cacheKey: string, requestId: string): void {
        if (this.#current.size >= this.#generationSize && !this.#current.has(cacheKey)) {
            this.#previous = this.#current;
            this.#current = new Map();
        }
        this.#current.set(cacheKey, requestId);
    }

    clear(): void {
        this.#current = new Map();
        this.#previous = new Map();
    }
}
