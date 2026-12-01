/**
 * A bounded cache for `uniqueKey`-based request deduplication.
 *
 * `RequestProvider.requestCache` only remembers the first batch of requests, so repeated
 * `addRequestsBatched()` calls with overlapping URLs re-submit already-enqueued requests
 * (https://github.com/apify/crawlee/issues/3120). This is a separate, cheaper cache we can populate on
 * every batch, storing the server-assigned `requestId` for each cache key. It holds at most `size`
 * entries, dropping the oldest first, and its memory follows what it holds: a queue that sees a handful
 * of requests (such as each per-domain queue of a `ThrottlingRequestManager`) costs a handful of entries,
 * not `size` slots allocated up front. A dropped key just causes a cache miss (a harmless re-submission)
 * but never a false hit — so a genuinely new request is never dropped.
 *
 * @internal
 */
export class RequestDeduplicationCache {
    readonly #entries = new Map<string, string>();
    readonly #size: number;

    // The limit is the same for every queue, so it's a fixed default rather than a per-consumer option.
    constructor(size = 1_000_000) {
        this.#size = size;
    }

    get(cacheKey: string): string | null {
        return this.#entries.get(cacheKey) ?? null;
    }

    add(cacheKey: string, requestId: string): void {
        // Re-adding a key makes it the newest, so the oldest is always the first in insertion order.
        this.#entries.delete(cacheKey);
        this.#entries.set(cacheKey, requestId);
        if (this.#entries.size > this.#size) {
            this.#entries.delete(this.#entries.keys().next().value!);
        }
    }

    clear(): void {
        this.#entries.clear();
    }
}
