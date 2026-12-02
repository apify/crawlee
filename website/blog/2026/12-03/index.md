---
slug: crawlee-v4
title: "Crawlee v4: Untangled"
description: "Crawlee v4 is out. Storage writes are transactional, a session carries its proxy, cookies and fingerprint, timeouts are separate, and most crawler internals can be swapped through interfaces."
authors: [JanB]
---

Crawlee v4 is out. It is the first major release since July 2022, and most of the work went into the public contract: fewer internals to reach into, objects you pass in where there used to be option bags, and standard types where we had our own. This post covers what you get. The [upgrading guide](https://crawlee.dev/js/docs/upgrading/upgrading-to-v4) covers what changed.

- [Installing and upgrading](/blog/crawlee-v4#installing-and-upgrading)
- [Timeouts that mean what they say](/blog/crawlee-v4#timeouts-that-mean-what-they-say)
- [Storage writes are transactional](/blog/crawlee-v4#storage-writes-are-transactional)
- [A session is a whole identity](/blog/crawlee-v4#a-session-is-a-whole-identity)
- [impit is the default HTTP client](/blog/crawlee-v4#impit-is-the-default-http-client)
- [Interfaces instead of options](/blog/crawlee-v4#interfaces-instead-of-options)
- [One concurrency budget for several crawlers](/blog/crawlee-v4#one-concurrency-budget-for-several-crawlers)
- [Leaning on standards](/blog/crawlee-v4#leaning-on-standards)
- [Storage backends](/blog/crawlee-v4#storage-backends)
- [Remote browsers](/blog/crawlee-v4#remote-browsers)
- [Crawlers stop stepping on each other](/blog/crawlee-v4#crawlers-stop-stepping-on-each-other)
- [Polite crawling](/blog/crawlee-v4#polite-crawling)
- [Smaller improvements](/blog/crawlee-v4#smaller-improvements)
- [In case you skipped a few 3.x releases](/blog/crawlee-v4#in-case-you-skipped-a-few-3x-releases)
- [Upgrading](/blog/crawlee-v4#upgrading)

<!-- truncate -->

## Installing and upgrading

Starting a new project:

```shell
npm install crawlee@latest
```

Upgrading an existing one from v3:

```shell
npx @crawlee/upgrade
```

This prints a prompt for your coding agent. Details are in the [upgrading section](/blog/crawlee-v4#upgrading) below.

Crawlee v4 needs Node.js 22.13 or newer and is published as native ESM. A CommonJS project can still `require()` it. Use TypeScript 5.8 or newer for type checking. The install got smaller along the way: `npm install crawlee` pulls in 199 packages and 67 MB, down from 293 packages and 106 MB in v3.

## Timeouts that mean what they say

In v3, navigation ran inside the request handler's time window and the two limits were added up, plus a ten second buffer. Set `requestHandlerTimeoutSecs: 60` on a `PlaywrightCrawler`, let a navigation hook hang, and the request failed after 130 seconds with a message that blamed the request handler.

In v4 the two phases are timed separately. `requestHandlerTimeoutSecs` covers your handler and nothing else. `navigationTimeoutSecs` covers the navigation together with its hooks. A route can have its own limit, and a handler can ask for more time once it knows how much work it has:

```typescript
import { createPlaywrightRouter } from 'crawlee';

const router = createPlaywrightRouter();

router.addHandler(
    'LIST',
    async ({ enqueueLinks }) => {
        await enqueueLinks({ label: 'DETAIL' });
    },
    { requestHandlerTimeoutSecs: 120 },
);

router.addHandler('DETAIL', async ({ page, extendTimeout }) => {
    const reviewPages = await page.locator('.pagination a').count();
    extendTimeout(reviewPages * 10);
});
```

## Storage writes are transactional

Consider a handler that stores two items and can fail between them:

```typescript
const crawler = new CheerioCrawler({
    async requestHandler({ $, pushData }) {
        await pushData(extractProduct($));

        if ($('.captcha').length > 0) throw new Error('Blocked');

        await pushData(extractReviews($));
    },
});
```

In v3, every failed attempt left a product in the dataset, so a request that succeeded on its third try stored the product three times. In v4, each request runs in a storage transaction. Dataset and key-value store writes are applied when the handler succeeds, and a handler that throws leaves nothing behind.

Requests you enqueue are still added right away and deduplicated by `uniqueKey`. If you need a write to land immediately, wrap it in `withDirectStorageAccess()`. If you want to turn this off across your entire crawler, set `transactionalStorage: false` in your crawler configuration. The [result storage guide](https://crawlee.dev/js/docs/guides/result-storage#transactional-storage) explains this in detail.

## A session is a whole identity

In v3, the three things that make up a scraper's identity were configured in three places: the proxy in `proxyConfiguration`, the fingerprint in `browserPoolOptions`, the cookies in the session. They had separate lifecycles, and proxy tiers and `maxSessionRotations` existed to work around that.

In v4, a session carries its proxy, cookies and fingerprint, and when it gets blocked all three are retired together. Every crawler uses a session pool. Session errors no longer have a retry budget of their own. They count toward `maxRequestRetries`.

For most projects, passing `proxyConfiguration` to the crawler is still all there is to it. When you want to decide what a fresh identity looks like, build the pool yourself:

```typescript
import { CheerioCrawler, Session, SessionPool } from 'crawlee';

const sessionPool = new SessionPool({
    sessionOptions: { maxUsageCount: 20 },
    createSessionFunction: async (options) =>
        new Session({
            ...options?.sessionOptions,
            proxyInfo: await proxyConfiguration.newProxyInfo(options?.sessionOptions?.proxyInfo),
        }),
});

const crawler = new CheerioCrawler({ sessionPool, requestHandler });
```

## impit is the default HTTP client

`HttpCrawler`, `CheerioCrawler` and `sendRequest()` now send their requests with [`impit`](https://github.com/apify/impit) instead of `got-scraping`. `impit` is an HTTP client written in Rust that impersonates a browser: its TLS handshake and headers match a real browser's, over HTTP/1.1, HTTP/2 or HTTP/3. In Crawlee, the session's fingerprint decides which browser it imitates, so a new session is a new, consistent identity.

It also speaks the Fetch API. `context.response` and the result of `sendRequest()` are native [`Response`](https://developer.mozilla.org/en-US/docs/Web/API/Response) objects:

```typescript
const crawler = new CheerioCrawler({
    async requestHandler({ request, response, sendRequest }) {
        if (response.status === 404) return;

        const apiResponse = await sendRequest({
            url: `${request.loadedUrl}.json`,
            headers: { accept: 'application/json' },
        });
        const data = await apiResponse.json();
    },
});
```

`sendRequest()` sends the session's cookies for you and respects a `Cookie` header you set yourself.

`got-scraping` has reached its end of life and will not receive further updates. If you cannot switch yet, the opt-in `@crawlee/got-scraping-client` package keeps it working in v4. Please move to `impit` when you can, and [tell us](https://github.com/apify/impit/issues) where it falls short. Any other client works too as long as it implements a single `fetch()`-shaped method.

## Interfaces instead of options

A v3 crawler created its collaborators itself and repeated their options: `sessionPoolOptions`, `browserPoolOptions`, `autoscaledPoolOptions`, `statisticsOptions`. That works for changing a number. Changing behavior usually meant subclassing, and the extension points were protected methods with underscores in their names.

In v4 you pass the structure in:

| v3 | v4 |
| --- | --- |
| `useSessionPool`, `sessionPoolOptions` | `sessionPool: ISessionPool` |
| `browserPoolOptions` | `browserPool: IBrowserPool` |
| `statisticsOptions` | `statistics: IStatistics` |
| `requestList` and `requestQueue` | `requestManager: IRequestManager` |
| `autoscaledPoolOptions` | `concurrencySystem: IConcurrencySystem` |
| `log` | `logger: CrawleeLogger` |
| `httpClient` shaped after got-scraping | `httpClient: IHttpClient` |

Leave an option out and the crawler builds the default, and tears it down when the crawler is destroyed. Pass your own and the crawler uses it as it is, but you are responsible for tearing it down at the end.

The crawling context follows the same idea. `extendContext` adds members to it, and they are typed in every hook and handler:

```typescript
const crawler = new CheerioCrawler({
    extendContext: () => ({ db }),
    async requestHandler({ $, db }) {
        await db.save({ title: $('title').text() });
    },
});
```

This is also why v4 has so many breaking changes. The number of `protected` members in the public API went down by roughly two thirds, and members that start with an underscore went from 160 to 21.

## One concurrency budget for several crawlers

In v3, each crawler had its own autoscaled pool. Two crawlers with `maxConcurrency: 20` ran up to 40 tasks on the same CPU and memory. The new `ConcurrencySystem` measures the load and enforces one limit for every crawler that shares it:

```typescript
import { CheerioCrawler, ConcurrencySystem, PlaywrightCrawler } from 'crawlee';

const concurrencySystem = new ConcurrencySystem({ maxConcurrency: 20 });
await concurrencySystem.start();

const http = new CheerioCrawler({ concurrencySystem, requestHandler });
const browser = new PlaywrightCrawler({ concurrencySystem, requestHandler });

await Promise.all([http.run(listUrls), browser.run(detailUrls)]);
await concurrencySystem.stop();
```

Because you hold the object, you can also change its limits while the crawl runs, or give it load signals of your own.

## Leaning on standards

Crawlee v3 had its own answer to several questions the JavaScript ecosystem has since settled. v4 uses the common answer wherever there is one:

- **HTTP is the Fetch API.** Responses are native `Response` objects, and a custom HTTP client implements a single `fetch()`-shaped method, as described above.
- **Validation is zod.** Crawlee checks its own options with [zod](https://zod.dev), and reports every problem at once instead of the first one.
- **Your validators are Standard Schema.** Wherever you hand Crawlee a schema, such as for a route's `userData`, it accepts anything that implements [Standard Schema](https://standardschema.dev).
- **URL patterns are globs and regular expressions.** The `include` option of `enqueueLinks()` replaces `globs`, `regexps` and our own pseudo-URL syntax.
- **Types come from where they are defined.** `CheerioAPI` is imported from `cheerio`, not re-exported under a name of ours.
- **Cleanup is explicit resource management.** Crawlers, pools and the concurrency system implement `Symbol.asyncDispose`, so `await using` shuts them down.

## Storage backends

The v3 `MemoryStorage` was the default file system storage that could also be told to stay in memory. v4 has two classes: `FileSystemStorageBackend`, the default, that always persists, and `MemoryStorageBackend` that never touches the disk. A crawler can be given a backend of its own, which then holds its request queue, datasets and key-value stores:

```typescript
import { CheerioCrawler, MemoryStorageBackend } from 'crawlee';

const crawler = new CheerioCrawler({
    storageBackend: new MemoryStorageBackend(),
    requestHandler,
});
```

If you maintain a custom backend, the contract is four classes now, down from seven.

## Remote browsers

`PlaywrightCrawler` and `PuppeteerCrawler` can connect to a browser running somewhere else, on any service that exposes a WebSocket or CDP endpoint. The crawler keeps managing sessions, retries and the request lifecycle.

```typescript
const crawler = new PlaywrightCrawler({
    remoteBrowser: {
        endpoint: `wss://browser.example.com?token=${token}`,
        // stay within the service's limit of concurrent sessions
        maxOpenBrowsers: 5,
    },
    requestHandler,
});
```

The [remote browser guide](https://crawlee.dev/js/docs/guides/remote-browser) covers services that need a session created and released around each connection.

## Crawlers stop stepping on each other

Two crawlers in one v3 process shared the default request queue unless you gave each its own, so an HTTP crawler and a browser crawler could consume each other's requests. In v4 the first crawler you create gets the default queue and every other one gets a queue of its own.

Calling `run()` a second time was already possible in v3, but what it did depended on where you ran it. With local storage it emptied the default queue first and crawled the same URLs again. With any other storage it kept the queue and crawled nothing. In v4 it does the same thing everywhere: nothing is purged between runs, a request that was already handled is not crawled again, and requests you add are.

```typescript
{
    await using crawler = new PlaywrightCrawler({ requestHandler });

    await crawler.run(startUrls);

    await crawler.addRequests(moreUrls);
    await crawler.run();
} // the browser pool is destroyed here
```

The crawler also keeps its browser pool between runs now and releases it when you dispose of the crawler. `await using` does that for you, and it works on Node.js 22+ when TypeScript compiles it. In plain JavaScript, call `crawler.destroy()`.

## Polite crawling

Crawlee could already skip what a site's robots.txt disallows. v4 adds the other half of being a well-behaved visitor, which is slowing down when a site asks you to. In v3 a robots.txt `Crawl-delay` was not enforced at all, and an HTTP 429 only retired the session and retried right away.

The new `ThrottlingRequestManager` paces each domain separately:

```typescript
import { CheerioCrawler, ThrottlingRequestManager } from 'crawlee';

const crawler = new CheerioCrawler({
    respectRobotsTxtFile: true,
    // Needed for `Crawl-delay` and 429 backoff. Without it, the crawler
    // does not pace the domain and logs a warning that says so.
    requestManager: new ThrottlingRequestManager({ domains: 'all' }),
    requestHandler,
});
```

- **`Crawl-delay` is honored.** With `respectRobotsTxtFile` on, requests to a domain are spaced by the delay its robots.txt asks for.
- **A 429 is treated as a rate limit.** The crawler waits for the time given in `Retry-After`, or backs off exponentially when there is none. The retry does not count against `maxRequestRetries`, and the session is left alone.
- **Only that domain waits.** Requests to every other domain keep going at full speed.

You can list specific domains instead of `'all'`. Setting `sameDomainDelaySecs` also works: the crawler then creates the manager itself, with that delay as the minimum.

## Smaller improvements

- **Run-scoped storages.** `Dataset.open({ alias: 'rejected' })` gives you an unnamed storage that lives for the run and is purged on the next start, like the default one. Key-value stores and request queues take an alias too.
- **Skipping a request.** `skipRequest()` on the crawling context marks the request as handled without counting it as a failure. It replaces the `noRetry`-and-throw workaround.
- **Links without enqueueing.** `extractLinks()` returns the URLs that `enqueueLinks()` would have added.
- **Microdata.** `extractMicrodata()` in `@crawlee/utils` reads schema.org microdata from HTML or a Cheerio object.
- **OpenTelemetry.** The new `@crawlee/otel` package traces request handling and forwards Crawlee logs to any OpenTelemetry backend.

## In case you skipped a few 3.x releases

A lot shipped in minor releases since 3.0. All of it is in v4, some under a new name:

- `AdaptivePlaywrightCrawler`, which decides per page whether it needs a browser (3.8)
- `StagehandCrawler` for AI-driven browser automation (3.16)
- pluggable HTTP clients (3.12), which made `impit` possible
- type-safe router labels and schema validation of `userData` (3.18)
- robots.txt and sitemap support: parsing utilities (3.7), a sitemap-backed request source (3.11), `discoverValidSitemaps()` (3.16)
- `handleCloudflareChallenge()` (3.13)
- shadow DOM and iframe expansion in `parseWithCheerio()` (3.9, 3.11)
- `FileDownload` and error snapshots (3.10)
- `maxCrawlDepth` (3.14) and `sameDomainDelaySecs` (3.5)
- async iterators for `Dataset` and `KeyValueStore` (3.16)
- custom load signals for autoscaling (3.17)

## Upgrading

The [upgrading guide](https://crawlee.dev/js/docs/upgrading/upgrading-to-v4) starts with a cheat sheet of renames and the changes most projects will hit. The rest is split into sections that only apply if you use what their title names.

If you work with a coding agent, let it do the first pass. This prints a migration prompt to hand over:

```shell
npx @crawlee/upgrade
```

A passing type check is not the end, though. These changes compile and behave differently:

- HTTP crawlers verify TLS certificates. Set `ignoreTlsErrors: true` to get the v3 behavior back.
- Blocked requests share the retry budget with every other failure. Raise `maxRequestRetries` if you relied on session rotations.
- Navigation hooks count against `navigationTimeoutSecs`, which is 30 seconds for HTTP crawlers.
- The default HTTP client is a different one, so compare block rates on your target site.
- `npm install --omit=optional` skips the native binaries of `impit` and the file system storage. Remove the flag from your Dockerfile.

If your project runs on Apify, upgrade the `apify` package to v4 in the same step. It has an [upgrading guide](https://docs.apify.com/sdk/js/docs/upgrading/upgrading-to-v4) of its own.

Crawlee v3 keeps receiving fixes for high and critical severity vulnerabilities for twelve months. New features and other fixes land in v4.

---

That's it for v4. It took a little over 500 commits, and more than 30 people from the community contributed to it. Thank you. The full list of changes is in the [changelog on GitHub](https://github.com/apify/crawlee/blob/master/CHANGELOG.md). If you run into problems or have questions, [open a GitHub discussion](https://github.com/apify/crawlee/discussions) or [join our Discord](https://apify.com/discord).
