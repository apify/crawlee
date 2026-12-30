---
slug: crawlee-with-obscura
title: 'Using Obscura as a remote browser for Crawlee'
description: 'Obscura is a headless browser written in Rust that exposes a Chrome DevTools Protocol endpoint. PlaywrightCrawler connects to it through the remoteBrowser option instead of launching a local browser.'
authors: [JindrichB]
---

[Obscura](https://github.com/h4ckf0r0day/obscura) is a headless browser written in Rust and distributed as a single binary. It runs JavaScript in V8 and exposes a Chrome DevTools Protocol (CDP) endpoint.

With the [`remoteBrowser`](https://crawlee.dev/js/api/browser-crawler/interface/BrowserCrawlerOptions#remoteBrowser) option, Crawlee connects to an existing CDP endpoint instead of launching a local browser.

<!-- truncate -->

## Running the CDP server

The `serve` command starts the CDP server. The default port is 9222.

```bash
obscura serve --port 9222
```

The `--stealth` flag enables a consistent browser fingerprint and TLS impersonation. Other flags are described in the [Obscura documentation](https://docs.obscura.sh).

## Sequential crawling

Obscura serves one page per CDP connection. Two pages opened on the same connection overwrite each other's execution context.

For crawls that process one page at a time, [`PlaywrightCrawler`](https://crawlee.dev/js/api/playwright-crawler/class/PlaywrightCrawler) connects to the endpoint set in the [`remoteBrowser`](https://crawlee.dev/js/api/browser-crawler/interface/BrowserCrawlerOptions#remoteBrowser) option, and `maxConcurrency: 1` keeps a single page open. The `cdp` protocol uses Playwright's `connectOverCDP()` method and is the default.

```typescript
import { PlaywrightCrawler } from 'crawlee';

const crawler = new PlaywrightCrawler({
    remoteBrowser: {
        endpoint: 'http://127.0.0.1:9222',
        protocol: 'cdp',
    },
    maxConcurrency: 1,
    maxRequestsPerCrawl: 20,
    requestHandler: async ({ request, enqueueLinks, log }) => {
        log.info(`crawled ${request.loadedUrl}`);

        await enqueueLinks({ strategy: 'same-hostname' });
    },
});

await crawler.run(['https://crawlee.dev/']);
```

## Concurrent crawling

To process multiple pages concurrently, each page needs its own CDP connection. The [`playwrightBrowserPool`](https://crawlee.dev/js/api/playwright-crawler/function/playwrightBrowserPool) factory accepts the same `remoteBrowser` option as the crawler, together with the browser pool options that limit each connection to one page. The resulting pool is passed to the crawler on the `browserPool` option. Internally, the pool connects through a [`RemotePlaywrightPlugin`](https://crawlee.dev/js/api/browser-pool/class/RemotePlaywrightPlugin).

```typescript
import { PlaywrightCrawler, playwrightBrowserPool } from 'crawlee';

const browserPool = playwrightBrowserPool({
    remoteBrowser: {
        endpoint: 'http://127.0.0.1:9222',
        protocol: 'cdp',
        maxOpenBrowsers: 4,
    },
    maxOpenPagesPerBrowser: 1,
    retireBrowserAfterPageCount: 1,
});

const crawler = new PlaywrightCrawler({
    browserPool,
    maxConcurrency: 4,
    maxRequestsPerCrawl: 20,
    requestHandler: async ({ request, enqueueLinks, log }) => {
        log.info(`crawled ${request.loadedUrl}`);

        await enqueueLinks({ strategy: 'same-hostname' });
    },
});

await crawler.run(['https://crawlee.dev/']);
await browserPool.destroy();
```

[`maxOpenPagesPerBrowser`](https://crawlee.dev/js/api/browser-pool/interface/BrowserPoolOptions#maxOpenPagesPerBrowser) limits each connection to one page. [`retireBrowserAfterPageCount`](https://crawlee.dev/js/api/browser-pool/interface/BrowserPoolOptions#retireBrowserAfterPageCount) closes each connection after its page is processed, so every request uses a new connection. [`maxOpenBrowsers`](https://crawlee.dev/js/api/browser-pool/interface/BrowserPoolOptions#maxOpenBrowsers) limits the number of simultaneous connections. Additional pages wait until a connection closes.

The crawler does not close a pool passed on the `browserPool` option, so one pool can be shared between several crawlers. The example closes the pool with `browserPool.destroy()` after the crawl.

## Fingerprints and screenshots

Crawlee does not inject browser fingerprints on remote connections. The fingerprint set by Obscura's `--stealth` flag is not overridden.

Screenshots require an Obscura build with the `render` feature. Builds without this feature reject the `Page.captureScreenshot` CDP command.
