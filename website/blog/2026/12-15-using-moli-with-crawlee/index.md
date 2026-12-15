---
slug: using-moli-with-crawlee
title: Using Moli with Crawlee
tags: [community]
description: Connect Crawlee to a local Moli browser, extract JavaScript-rendered quotes, and add a page to the queue while the crawl is running.
authors: [Lexmount]
---

> 👉 This article was written by the Moli team at [Lexmount](https://github.com/lexmount).

[Moli](https://github.com/lexmount/moli) is an open-source headless browser written in Rust. It runs page JavaScript and speaks the Chrome DevTools Protocol (CDP), so Playwright and Crawlee can drive it the way they drive Chrome.

View the source of the JavaScript edition of Quotes to Scrape and you'll find an array of quotes. A page script turns them into `.quote` elements. In this tutorial, Moli runs that script while Crawlee manages the queue. You'll start with three URLs, add a fourth from inside the request handler, and save the quotes and their authors to JSON.

<!-- truncate -->

## Start a local Moli browser

We tested on Apple Silicon with Node.js `24.22.0`, Moli `1.1.30`, Crawlee `4.0.0`, and Playwright `1.65.1`. Crawlee v4 requires Node.js 22.15 or later. Its `remoteBrowser` option lets the crawler use a browser you start separately, as the [remote browser guide](https://crawlee.dev/js/docs/guides/remote-browser) explains.

Download the archive for your system from the [Moli 1.1.30 release](https://github.com/lexmount/moli/releases/tag/v1.1.30), extract it, and put the `moli` executable on your `PATH`. The release has builds for macOS, Linux, and Windows on both ARM64 and x86_64. On Apple Silicon, use `moli-aarch64-apple-darwin.tar.gz`. In one terminal, start Moli and leave it running.

```sh
moli --version
moli serve --host 127.0.0.1 --port 19222 --layout --resource
```

If your network requires an outbound HTTP proxy, set `PROXY_URL` to its address and append `--http-proxy "$PROXY_URL"` to the `moli serve` command. The proxy carries only the pages Moli loads. Crawlee still connects to Moli directly, and `--host` should stay `127.0.0.1`, because anyone who can reach the CDP port can control the browser.

In a second terminal, check that `/json/version` reports `Moli-Version` as `1.1.30`. Then create the project. Playwright will connect to the browser you just started over CDP.

```sh
curl -fsS http://127.0.0.1:19222/json/version
node --version
mkdir moli-crawlee && cd moli-crawlee
npm init -y
PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install --save-exact crawlee@4.0.0 playwright@1.65.1
```

## Read the quotes and queue a fourth page

Save the following as `crawl.mjs`. The three seed URLs give you a JavaScript-rendered page, a plain HTML page, and the Quotes to Scrape home page. When the handler reaches the home page, it adds the `love` tag page to Crawlee's queue. Each page's result goes to Crawlee's default dataset, and `exportData` writes the dataset to a JSON file at the end. The crawler uses one browser connection and handles one request at a time.

```js
import { PlaywrightCrawler } from 'crawlee';

const home = 'https://quotes.toscrape.com/';
const crawler = new PlaywrightCrawler({
    remoteBrowser: { endpoint: 'http://127.0.0.1:19222', protocol: 'cdp', maxOpenBrowsers: 1 },
    maxConcurrency: 1,
    navigationTimeoutSecs: 60,
    requestHandlerTimeoutSecs: 60,
    async requestHandler({ page, request, response, addRequests, pushData }) {
        if (response?.status() !== 200) throw new Error(`Unexpected response for ${request.url}`);
        if (request.url.startsWith(home)) {
            await page.waitForFunction(() => document.querySelectorAll('.quote').length === 10);
        }
        const data = await page.evaluate(() => ({
            title: document.title,
            quotes: Array.from(document.querySelectorAll('.quote'), (item) => ({
                text: item.querySelector('.text').textContent.trim(),
                author: item.querySelector('.author').textContent.trim(),
            })),
        }));
        if (request.url === home) await addRequests([`${home}tag/love/`]);
        await pushData({ url: request.url, retries: request.retryCount, ...data });
    },
});

await crawler.run([`${home}js/`, 'https://example.org/', home]);
const rows = await crawler.exportData(process.argv[2] ?? 'results.json');
if (rows.length !== 4) throw new Error(`Expected four pages, got ${rows.length}`);
```

On the `/js/` page, a script builds the quotes after the HTML arrives, so the handler has to wait for them. The home page and the tag page already have their quotes in the HTML, and the same wait returns right away. A successful HTTP response tells you the document arrived. Waiting for ten `.quote` elements tells you the data is ready to read. The count is specific to these three demo pages. For another site, choose a selector and a readiness condition that match its content.

## Run it twice and inspect the output

Leave Moli running in the first terminal. In the project terminal, save each run to its own file and print the fields you need to check the second run.

```sh
node crawl.mjs run-1.json
node crawl.mjs run-2.json
node -e "for (const r of require('./run-2.json')) console.log(r.url, r.quotes.length, r.retries)"
```

| URL | Quotes | Retries |
| --- | ---: | ---: |
| `https://quotes.toscrape.com/js/` | 10 | 0 |
| `https://example.org/` | 0 | 0 |
| `https://quotes.toscrape.com/` | 10 | 0 |
| `https://quotes.toscrape.com/tag/love/` | 10 | 0 |

Both runs returned four records with zero retries. The table shows the second run. Retry counts and completion order can vary. In the JSON, the JavaScript page has the title `Quotes to Scrape` and its first quote has `Albert Einstein` in the `author` field. Seeing the tag URL in the same file confirms that the request added during the crawl was processed. Stop Moli with Ctrl+C in the first terminal when you're done.

## How much memory does Moli use?

Moli runs as a single process, while Chrome starts a tree of them. Lexbench-Headless-Browser, Lexmount's public browser benchmark, measures memory as PSS (proportional set size) across each browser's whole process tree, so memory shared between processes is counted once. In its August 2026 resource run, over 557 CDP and web-platform tasks that every engine completed, Moli's median peak memory per task was 92 MiB and Chrome's was 697 MiB. The [resource card](https://github.com/lexmount/Lexbench-Headless-Browser/blob/main/docs/reports/resource-card-20260812.md) lists the method and the full data.

The same benchmark shows the trade-off. Across 1,308 automation tasks, Moli passed 81.9% and Chrome passed 99.8%, according to the [five-engine report](https://github.com/lexmount/Lexbench-Headless-Browser/blob/kitesurf-eval/docs/reports/five-engine-report-20260813.md). Both runs predate Moli 1.1.30, and neither counts the memory of Crawlee's own Node.js process. Before you move a crawler to Moli, run it against the sites you scrape and compare the results and memory use with Chrome.
