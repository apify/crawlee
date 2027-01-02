import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { Readable } from 'node:stream';

import type { ConcurrencySystemOptions } from '@crawlee/basic';
import { MemoryStorageBackend, serviceLocator } from '@crawlee/core';
import {
    ConcurrencySystem,
    HttpCrawler,
    HttpStatusCodeError,
    NavigationSkippedError,
    PersistentRateLimitError,
    RequestList,
    RequestQueue,
    SessionPool,
    ThrottlingRequestManager,
} from '@crawlee/http';
import type { CustomFetchOptions } from '@crawlee/http-client';
import { FetchHttpClient, ResponseWithUrl } from '@crawlee/http-client';
import type { ProxyInfo, SendRequestOptions } from '@crawlee/types';
import { sleep } from '@crawlee/utils';
import iconv from 'iconv-lite';

const router = new Map<string, http.RequestListener>();
router.set('/', (req, res) => {
    res.setHeader('content-type', 'text/html; charset=utf-8');
    res.end(`<html><head><title>Example Domain</title></head></html>`);
});

router.set('/hello.html', (req, res) => {
    res.end(`<html><head><title>Example Domain</title></head></html>`);
});

router.set('/noext', (req, res) => {
    res.end(`<html><head><title>Example Domain</title></head></html>`);
});

router.set('/feed.xml', (req, res) => {
    res.setHeader('content-type', 'application/rss+xml; charset=utf-8');
    res.end(
        `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel>` +
            `<item><title>Post one</title><link>https://example.com/one</link></item>` +
            `<item><title>Post two</title><link>https://example.com/two</link></item>` +
            `</channel></rss>`,
    );
});

router.set('/invalidContentType', (req, res) => {
    res.setHeader('content-type', 'crazy-stuff; charset=utf-8');
    res.end(`<html><head><title>Example Domain</title></head></html>`);
});

router.set('/setCookie', (req, res) => {
    res.setHeader('content-type', 'text/html');
    res.setHeader('set-cookie', 'first=1');
    res.end();
});

router.set('/redirectAndCookies', (req, res) => {
    res.setHeader('content-type', 'text/html');
    res.setHeader('set-cookie', 'foo=bar');
    res.setHeader('location', '/cookies');
    res.statusCode = 302;
    res.end();
});

router.set('/cookies', (req, res) => {
    res.setHeader('content-type', 'text/html');
    res.end(JSON.stringify(req.headers.cookie));
});

router.set('/redirectWithoutCookies', (req, res) => {
    res.setHeader('location', '/cookies');
    res.statusCode = 302;
    res.end();
});

router.set('/echo', (req, res) => {
    res.setHeader('content-type', 'text/html');
    req.pipe(res);
});

router.set('/500Error', (req, res) => {
    res.statusCode = 500;
    res.end();
});

router.set('/403-with-octet-stream', (req, res) => {
    res.setHeader('content-type', 'application/octet-stream');
    res.statusCode = 403;
    res.end();
});

router.set('/meta-charset', (req, res) => {
    const text = 'Žluťoučký kůň';
    const html = `<html><head><meta http-equiv="Content-Type" content="text/html; charset=windows-1250"></head><body>${text}</body></html>`;
    res.setHeader('content-type', 'text/html'); // no charset in HTTP header
    res.end(iconv.encode(html, 'windows-1250'));
});

router.set('/meta-charset-html5', (req, res) => {
    const text = 'Žluťoučký kůň';
    const html = `<html><head><meta charset="windows-1250"></head><body>${text}</body></html>`;
    res.setHeader('content-type', 'text/html'); // no charset in HTTP header
    res.end(iconv.encode(html, 'windows-1250'));
});

router.set('/header-latin1', (req, res) => {
    const text = 'caf\u00e9';
    const html = `<html><head><title>latin1</title></head><body><p>${text}</p></body></html>`;
    res.setHeader('content-type', 'text/html; charset=latin1');
    res.end(Buffer.from(html, 'latin1'));
});

router.set('/header-utf16le', (req, res) => {
    const text = 'caf\u00e9';
    const html = `<html><head><title>utf16le</title></head><body><p>${text}</p></body></html>`;
    res.setHeader('content-type', 'text/html; charset=utf-16le');
    res.end(Buffer.from(`﻿${html}`, 'utf16le'));
});

router.set('/header-utf8-bom', (req, res) => {
    const text = 'café';
    const html = `<html><head><title>utf8 bom</title></head><body><p>${text}</p></body></html>`;
    res.setHeader('content-type', 'text/html; charset=utf-8');
    res.end(Buffer.from(`﻿${html}`, 'utf8'));
});

router.set('/500-utf16le', (req, res) => {
    res.statusCode = 500;
    res.setHeader('content-type', 'text/html; charset=utf-16le');
    res.end(Buffer.from('café', 'utf16le'));
});

router.set('/500-json-empty', (req, res) => {
    res.statusCode = 500;
    res.setHeader('content-type', 'application/json');
    res.end();
});

router.set('/500-json-malformed', (req, res) => {
    res.statusCode = 500;
    res.setHeader('content-type', 'application/json');
    res.end('{invalid');
});

router.set('/500-json-null', (req, res) => {
    res.statusCode = 500;
    res.setHeader('content-type', 'application/json');
    res.end('null');
});

// the AWS WAF challenge interstitial, as served in October 2026: a `202` with an empty title and no content
router.set('/awsWafChallenge', (req, res) => {
    res.statusCode = 202;
    res.setHeader('content-type', 'text/html; charset=UTF-8');
    res.setHeader('x-amzn-waf-action', 'challenge');
    res.end(`<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title></title>
    <script type="text/javascript">
    window.awsWafCookieDomainList = ['example.com'];
    window.gokuProps = { "key": "AQIDAHjcYu", "iv": "CgAGUjJldAAABiGQ", "context": "loYdKdld00dlbxeUxL9OCW1a9K3GDRIu" };
    </script>
    <script src="https://fb423e1ef94f.6277d64d.us-east-1.token.awswaf.com/fb423e1ef94f/c3382d439950/916d943f6a58/challenge.js"></script>
</head>
<body>
    <div id="challenge-container"></div>
    <noscript>
        <h1>JavaScript is disabled</h1>
        In order to continue, we need to verify that you're not a robot.
    </noscript>
</body>
</html>`);
});

// the CAPTCHA a failed AWS WAF challenge escalates to, served with a `405`
router.set('/awsWafCaptcha', (req, res) => {
    res.statusCode = 405;
    res.setHeader('content-type', 'text/html; charset=UTF-8');
    res.setHeader('x-amzn-waf-action', 'captcha');
    res.end(`<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>Human Verification</title>
    <script src="https://fb423e1ef94f.6277d64d.us-east-1.token.awswaf.com/fb423e1ef94f/c3382d439950/916d943f6a58/challenge.js"></script>
    <script src="https://fb423e1ef94f.6277d64d.us-east-1.captcha.awswaf.com/fb423e1ef94f/c3382d439950/916d943f6a58/captcha.js"></script>
</head>
<body>
    <div id="captcha-container"></div>
</body>
</html>`);
});

// a regular page of a site that loads the AWS WAF integration scripts and embeds the CAPTCHA into its own form
router.set('/awsWafIntegration', (req, res) => {
    res.setHeader('content-type', 'text/html; charset=UTF-8');
    res.end(`<!DOCTYPE html>
<html lang="en">
<head>
    <title>Example Domain</title>
    <script src="https://fb423e1ef94f.us-east-1.sdk.awswaf.com/fb423e1ef94f/c3382d439950/challenge.js" defer></script>
    <script src="https://fb423e1ef94f.us-east-1.captcha.awswaf.com/fb423e1ef94f/c3382d439950/captcha.js" defer></script>
</head>
<body>
    <div id="content">
        <form><div id="captcha-container"></div><div id="challenge-container"></div></form>
    </div>
</body>
</html>`);
});

let server: http.Server;
let url: string;

beforeAll(async () => {
    server = http.createServer((request, response) => {
        try {
            const requestUrl = new URL(request.url!, 'http://localhost');
            router.get(requestUrl.pathname)!(request, response);
        } catch (error) {
            response.destroy();
        }
    });

    await new Promise<void>((resolve) =>
        server.listen(() => {
            url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
            resolve();
        }),
    );
});

afterAll(async () => {
    await new Promise((resolve) => server.close(resolve));
});

beforeEach(async () => {
    serviceLocator.setStorageBackend(new MemoryStorageBackend());
});

test('works', async () => {
    const results: string[] = [];

    const crawler = new HttpCrawler({
        maxRequestRetries: 0,
        requestHandler: ({ body }) => {
            results.push(body as string);
        },
    });

    await crawler.run([url]);

    expect(results[0].includes('Example Domain')).toBeTruthy();
});

/**
 * Records the budget of the {@apilink ConcurrencySystem} the crawler builds for itself, *as configured* — i.e. before
 * `start()` arms the autoscaler.
 */
class ObservableHttpCrawler extends HttpCrawler {
    /** The default governor's budget at the moment the crawler built it. */
    asConfigured?: { desiredConcurrency: number; maxConcurrency: number };

    protected override createDefaultConcurrencySystem(options: ConcurrencySystemOptions): ConcurrencySystem {
        const system = super.createDefaultConcurrencySystem(options);

        this.asConfigured = {
            desiredConcurrency: system.desiredConcurrency,
            maxConcurrency: system.maxConcurrency,
        };

        return system;
    }
}

test('builds an HTTP-optimized default ConcurrencySystem and owns its lifecycle', async () => {
    const startSpy = vitest.spyOn(ConcurrencySystem.prototype, 'start');
    const stopSpy = vitest.spyOn(ConcurrencySystem.prototype, 'stop');

    try {
        const crawler = new ObservableHttpCrawler({
            maxRequestRetries: 0,
            requestHandler: () => {},
        });

        await crawler.run([url]);

        // The HTTP-optimized starting concurrency made it into the default system...
        expect(crawler.asConfigured!.desiredConcurrency).toBe(10);
        // ...and the crawler owns the default system, so it drives its lifecycle.
        expect(startSpy).toHaveBeenCalledTimes(1);
        expect(stopSpy).toHaveBeenCalledTimes(1);
    } finally {
        startSpy.mockRestore();
        stopSpy.mockRestore();
    }
});

test('concurrency shortcuts coexist with the HTTP-optimized defaults', async () => {
    const crawler = new ObservableHttpCrawler({
        maxConcurrency: 5,
        maxRequestRetries: 0,
        requestHandler: () => {},
    });

    await crawler.run([url]);

    // The shortcut applies, and the governor really is the one wired into the pool (autoscaling never moves the
    // ceiling, so this one is safe to read after the run)...
    expect((crawler.concurrencySystem! as ConcurrencySystem).maxConcurrency).toBe(5);
    // ...without discarding the HTTP-optimized starting concurrency, which the max then caps.
    expect(crawler.asConfigured!.desiredConcurrency).toBe(5);
});

test('initialConcurrency overrides the HTTP-optimized starting concurrency', async () => {
    const crawler = new ObservableHttpCrawler({
        initialConcurrency: 3,
        maxRequestRetries: 0,
        requestHandler: () => {},
    });

    await crawler.run([url]);

    expect(crawler.asConfigured!.desiredConcurrency).toBe(3);
});

test('parseWithCheerio works', async () => {
    const results: string[] = [];

    const crawler = new HttpCrawler({
        maxRequestRetries: 0,
        requestHandler: async ({ parseWithCheerio }) => {
            const $ = await parseWithCheerio('title');
            results.push($('title').text());
        },
    });

    await crawler.run([`${url}/hello.html`]);

    expect(results).toStrictEqual(['Example Domain']);
});

// `<link>` is a void element in HTML, so an HTML parser drops its content - the XML feeds that
// `HttpCrawler` also serves have to be parsed in xml mode to survive.
test('parseWithCheerio parses XML responses as XML', async () => {
    const results: string[][] = [];

    const crawler = new HttpCrawler({
        maxRequestRetries: 0,
        additionalMimeTypes: ['application/rss+xml'],
        requestHandler: async ({ parseWithCheerio }) => {
            const $ = await parseWithCheerio();
            results.push(
                $('item > link')
                    .map((_i, el) => $(el).text())
                    .get(),
            );
        },
    });

    await crawler.run([`${url}/feed.xml`]);

    expect(results).toStrictEqual([['https://example.com/one', 'https://example.com/two']]);
});

test('should parse content type from header', async () => {
    const results: { type: string; encoding: BufferEncoding }[] = [];

    const crawler = new HttpCrawler({
        maxRequestRetries: 0,
        requestHandler: ({ contentType }) => {
            results.push(contentType);
        },
    });

    await crawler.run([url]);

    expect(results).toStrictEqual([
        {
            type: 'text/html',
            encoding: 'utf-8',
        },
    ]);
});

test('should parse content type from file extension', async () => {
    const results: { type: string; encoding: BufferEncoding }[] = [];

    const crawler = new HttpCrawler({
        maxRequestRetries: 0,
        requestHandler: ({ contentType }) => {
            results.push(contentType);
        },
    });

    await crawler.run([`${url}/hello.html`]);

    expect(results).toStrictEqual([
        {
            type: 'text/html',
            encoding: 'utf-8',
        },
    ]);
});

test('no content type defaults to octet-stream', async () => {
    const results: { type: string; encoding: BufferEncoding }[] = [];

    const crawler = new HttpCrawler({
        maxRequestRetries: 0,
        additionalMimeTypes: ['*/*'],
        requestHandler: ({ contentType }) => {
            results.push(contentType);
        },
    });

    await crawler.run([`${url}/noext`]);

    expect(results).toStrictEqual([
        {
            type: 'application/octet-stream',
            encoding: 'utf-8',
        },
    ]);
});

test('invalid content type defaults to octet-stream', async () => {
    const results: { type: string; encoding: BufferEncoding }[] = [];

    const crawler = new HttpCrawler({
        maxRequestRetries: 0,
        additionalMimeTypes: ['*/*'],
        requestHandler: ({ contentType }) => {
            results.push(contentType);
        },
    });

    await crawler.run([`${url}/invalidContentType`]);

    expect(results).toStrictEqual([
        {
            type: 'application/octet-stream',
            encoding: 'utf-8',
        },
    ]);
});

test('rejects an unparseable mime type in additionalMimeTypes', () => {
    expect(() => new HttpCrawler({ additionalMimeTypes: ['not a mime type'], requestHandler: async () => {} })).toThrow(
        'Can not parse mime type not a mime type from "options.additionalMimeTypes".',
    );
});

test('decodes charset from http-equiv meta tag when absent in HTTP header', async () => {
    const results: string[] = [];

    const crawler = new HttpCrawler({
        maxRequestRetries: 0,
        requestHandler: ({ body }) => {
            results.push(body as string);
        },
    });

    await crawler.run([`${url}/meta-charset`]);

    expect(results[0]).toContain('Žluťoučký kůň');
});

test('decodes charset from HTML5 meta charset attribute when absent in HTTP header', async () => {
    const results: string[] = [];

    const crawler = new HttpCrawler({
        maxRequestRetries: 0,
        requestHandler: ({ body }) => {
            results.push(body as string);
        },
    });

    await crawler.run([`${url}/meta-charset-html5`]);

    expect(results[0]).toContain('Žluťoučký kůň');
});

test.each(['/header-latin1', '/header-utf16le', '/header-utf8-bom'])(
    'decodes HTML using the Buffer charset in the header: %s',
    async (path) => {
        const results: { body: string; text: string }[] = [];
        const expected = 'caf\u00e9';

        const crawler = new HttpCrawler({
            maxRequestRetries: 0,
            requestHandler: async ({ body, parseWithCheerio }) => {
                const $ = await parseWithCheerio();
                results.push({ body: body as string, text: $('p').text() });
            },
        });

        await crawler.run([`${url}${path}`]);

        expect(results).toHaveLength(1);
        expect(results[0].body).toMatch(/^<html>/);
        expect(results[0].body).toContain(expected);
        expect(results[0].text).toBe(expected);
    },
);

test('decodes error responses using the charset in the header', async () => {
    const errors: string[] = [];

    const crawler = new HttpCrawler({
        maxRequestRetries: 0,
        requestHandler: () => {},
        failedRequestHandler: (_context, error) => {
            errors.push(error.message);
        },
    });

    await crawler.run([`${url}/500-utf16le`]);

    expect(errors).toEqual(['500 - Internal Server Error: café']);
});

test.each([
    ['/500-json-empty', '500 - Internal Server Error: '],
    ['/500-json-malformed', '500 - Internal Server Error: {invalid'],
    ['/500-json-null', '500 - null'],
])('throws HttpStatusCodeError for non-object or invalid JSON error responses: %s', async (path, expectedMessage) => {
    const errors: Error[] = [];

    const crawler = new HttpCrawler({
        maxRequestRetries: 0,
        requestHandler: () => {},
        failedRequestHandler: (_context, error) => {
            errors.push(error);
        },
    });

    await crawler.run([`${url}${path}`]);

    expect(errors).toHaveLength(1);
    expect(errors[0]).toBeInstanceOf(HttpStatusCodeError);
    expect((errors[0] as HttpStatusCodeError).statusCode).toBe(500);
    expect(errors[0].message).toBe(expectedMessage);
});

test('handles cookies from redirects', async () => {
    const results: string[] = [];

    const crawler = new HttpCrawler({
        sessionPool: new SessionPool({
            maxPoolSize: 1,
        }),
        requestHandler: async ({ body }) => {
            results.push(JSON.parse(body.toString()));
        },
    });

    await crawler.run([`${url}/redirectAndCookies`]);

    expect(results).toStrictEqual(['foo=bar']);
});

test('handles cookies from redirects when the session already has cookies', async () => {
    const results: string[] = [];

    const crawler = new HttpCrawler({
        sessionPool: new SessionPool({
            maxPoolSize: 1,
            // isolated so that cookies stored by the other tests don't leak in
            persistStateKey: 'CRAWLEE_SESSION_POOL_STATE_setCookie',
        }),
        maxConcurrency: 1,
        requestHandler: async ({ body }) => {
            results.push(body.toString());
        },
    });

    await crawler.run([`${url}/setCookie`, `${url}/redirectAndCookies`]);

    expect(results[1]).toBe('"first=1; foo=bar"');
});

test('handles cookies from redirects - no empty cookie header', async () => {
    const results: string[] = [];

    const crawler = new HttpCrawler({
        sessionPool: new SessionPool({
            maxPoolSize: 1,
        }),
        requestHandler: async ({ body }) => {
            const str = body.toString();

            if (str !== '') {
                results.push(JSON.parse(str));
            }
        },
    });

    await crawler.run([`${url}/redirectWithoutCookies`]);

    expect(results).toStrictEqual([]);
});

test('no empty cookie header', async () => {
    const results: string[] = [];

    const crawler = new HttpCrawler({
        sessionPool: new SessionPool({
            maxPoolSize: 1,
        }),
        requestHandler: async ({ body }) => {
            const str = body.toString();

            if (str !== '') {
                results.push(JSON.parse(str));
            }
        },
    });

    await crawler.run([`${url}/cookies`]);

    expect(results).toStrictEqual([]);
});

test('POST with undefined (empty) payload', async () => {
    const results: string[] = [];

    const crawler = new HttpCrawler({
        requestHandler: async ({ body }) => {
            results.push(body.toString());
        },
    });

    await crawler.run([
        {
            url: `${url}/echo`,
            payload: undefined,
            method: 'POST',
        },
    ]);

    expect(results).toStrictEqual(['']);
});

test('should ignore http error status codes set by user', async () => {
    const failed: any[] = [];

    const crawler = new HttpCrawler({
        minConcurrency: 2,
        maxConcurrency: 2,
        ignoreHttpErrorStatusCodes: [500],
        requestHandler: () => {},
        failedRequestHandler: ({ request }) => {
            failed.push(request);
        },
    });

    await crawler.run([`${url}/500Error`]);

    expect((crawler.concurrencySystem! as ConcurrencySystem).minConcurrency).toBe(2);
    expect(failed).toHaveLength(0);
});

test('should throw an error on http error status codes set by user', async () => {
    const failed: any[] = [];

    const crawler = new HttpCrawler({
        minConcurrency: 2,
        maxConcurrency: 2,
        additionalHttpErrorStatusCodes: [200],
        requestHandler: () => {},
        failedRequestHandler: ({ request }) => {
            failed.push(request);
        },
    });

    await crawler.run([`${url}/hello.html`]);

    expect((crawler.concurrencySystem! as ConcurrencySystem).minConcurrency).toBe(2);
    expect(failed).toHaveLength(1);
});

test('should work with delete requests', async () => {
    const failed: any[] = [];

    const cheerioCrawler = new HttpCrawler({
        maxConcurrency: 1,
        maxRequestRetries: 0,
        navigationTimeoutSecs: 5,
        requestHandlerTimeoutSecs: 5,
        requestHandler: async () => {},
        failedRequestHandler: async ({ request }) => {
            failed.push(request);
        },
    });

    await cheerioCrawler.run([
        {
            url,
            method: 'DELETE',
        },
    ]);

    expect(failed).toHaveLength(0);
});

test('should retry on 403 even with disallowed content-type', async () => {
    const succeeded: any[] = [];

    const crawler = new HttpCrawler({
        maxConcurrency: 1,
        maxRequestRetries: 1,
        preNavigationHooks: [
            async ({ request }) => {
                // mock 403 response with octet stream on first request attempt, but not on
                // subsequent retries, so the request should eventually succeed
                if (request.retryCount === 0) {
                    request.url = `${url}/403-with-octet-stream`;
                } else {
                    request.url = url;
                }
            },
        ],
        requestHandler: async ({ request }) => {
            succeeded.push(request);
        },
    });

    await crawler.run([url]);

    expect(succeeded).toHaveLength(1);
    expect(succeeded[0].retryCount).toBe(1);
});

test.each([
    ['skipped for its content type', 'application/octet-stream', [], 'served Content-Type application/octet-stream'],
    [
        'failed in a post-navigation hook',
        'text/html',
        [
            () => {
                throw new Error('post-navigation hook failed');
            },
        ],
        'post-navigation hook failed',
    ],
])('releases the connection of a response %s', async (_, contentType, postNavigationHooks, expectedError) => {
    let connectionClosed!: Promise<void>;
    router.set('/endless', (req, res) => {
        connectionClosed = new Promise((resolve) => res.on('close', resolve));
        res.setHeader('content-type', contentType);
        // Never ends, so only the client giving up on the body closes the connection.
        res.write(Buffer.alloc(1024));
    });

    const failed: string[] = [];
    const crawler = new HttpCrawler({
        maxRequestRetries: 0,
        postNavigationHooks,
        requestHandler: async () => {},
        failedRequestHandler: async ({ request }) => {
            failed.push(...request.errorMessages);
        },
    });

    await crawler.run([`${url}/endless`]);

    expect(failed).toHaveLength(1);
    expect(failed[0]).toContain(expectedError);
    await expect(
        Promise.race([connectionClosed.then(() => 'closed'), sleep(2000).then(() => 'still open')]),
    ).resolves.toBe('closed');
});

test.each([
    ['challenge served with a 202 status', '/awsWafChallenge', '#challenge-container'],
    ['CAPTCHA served with a 405 status', '/awsWafCaptcha', '#captcha-container'],
])('retryOnBlocked detects the AWS WAF %s', async (_name, path, container) => {
    const succeeded: any[] = [];
    const errorMessages: string[] = [];

    const crawler = new HttpCrawler({
        maxConcurrency: 1,
        maxRequestRetries: 1,
        retryOnBlocked: true,
        requestHandler: async ({ request }) => {
            succeeded.push(request);
        },
        failedRequestHandler: async ({ request }) => {
            errorMessages.push(...request.errorMessages);
        },
    });

    await crawler.run([`${url}${path}`]);

    expect(succeeded).toHaveLength(0);
    expect(errorMessages).toHaveLength(2);
    expect(errorMessages.every((x) => x.includes('Found selectors') && x.includes(container))).toBe(true);
});

test('retryOnBlocked lets through a regular page that loads the AWS WAF integration scripts', async () => {
    const succeeded: any[] = [];
    const failed: any[] = [];

    const crawler = new HttpCrawler({
        maxConcurrency: 1,
        maxRequestRetries: 0,
        retryOnBlocked: true,
        requestHandler: async ({ request }) => {
            succeeded.push(request);
        },
        failedRequestHandler: async ({ request }) => {
            failed.push(request);
        },
    });

    await crawler.run([`${url}/awsWafIntegration`]);

    expect(succeeded).toHaveLength(1);
    expect(failed).toHaveLength(0);
});

test('navigation hooks can override context members via return value', async () => {
    let observedBody: string | undefined;
    let observedStatus: number | undefined;
    let postHookSawOverride = false;

    const crawler = new HttpCrawler({
        maxRequestRetries: 0,
        postNavigationHooks: [
            async ({ request }) => ({
                response: new ResponseWithUrl('<html>overridden body</html>', {
                    url: request.url,
                    status: 201,
                    headers: { 'content-type': 'text/html; charset=utf-8' },
                }),
            }),
            async ({ response }) => {
                postHookSawOverride = response.status === 201;
            },
        ],
        requestHandler: async ({ body, response }) => {
            observedBody = body.toString();
            observedStatus = response.status;
        },
    });

    await crawler.run([url]);

    expect(postHookSawOverride).toBe(true);
    expect(observedStatus).toBe(201);
    expect(observedBody).toContain('overridden body');
});

test('extendContext is visible to pre/post-navigation hooks and the request handler', async () => {
    const seenIn: Record<string, unknown> = {};

    const crawler = new HttpCrawler({
        maxRequestRetries: 0,
        extendContext: () => ({ injected: 'from-extend-context' }),
        preNavigationHooks: [
            async (context) => {
                seenIn.preNavigation = context.injected;
            },
        ],
        postNavigationHooks: [
            async (context) => {
                seenIn.postNavigation = context.injected;
            },
        ],
        requestHandler: async (context) => {
            seenIn.requestHandler = context.injected;
        },
    });

    await crawler.run([url]);

    expect(seenIn.preNavigation).toBe('from-extend-context');
    expect(seenIn.postNavigation).toBe('from-extend-context');
    expect(seenIn.requestHandler).toBe('from-extend-context');
});

test('skipRequest() in a navigation hook skips the request and rolls back its storage writes', async () => {
    const onSkippedRequest = vitest.fn();
    const requestHandler = vitest.fn();

    const crawler = new HttpCrawler({
        maxRequestRetries: 3,
        preNavigationHooks: [
            async ({ pushData, skipRequest }) => {
                await pushData({ written: 'before the skip' });
                skipRequest('already scraped');
            },
        ],
        requestHandler,
        onSkippedRequest,
    });

    const stats = await crawler.run([url]);

    expect(requestHandler).not.toHaveBeenCalled();
    expect(stats).toMatchObject({ requestsFailed: 0, requestsSucceeded: 0 });
    expect(onSkippedRequest).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ reason: 'manual', message: 'already scraped' }),
    );
    await expect(crawler.getData()).resolves.toMatchObject({ items: [] });
});

test('marks a skipNavigation request as handled via the proxied context', async () => {
    // A RequestQueue (unlike RequestList) serializes the whole request during bookkeeping.
    const requestQueue = await RequestQueue.open();
    const { uniqueKey } = await requestQueue.addRequest({ url, userData: { foo: 'bar' }, skipNavigation: true });
    const failedRequestHandler = vitest.fn();

    await new HttpCrawler({
        requestQueue,
        maxRequestRetries: 0,
        requestHandler: async ({ request }) => {
            expect(() => request.loadedUrl).toThrow(NavigationSkippedError);
        },
        failedRequestHandler,
    }).run();

    expect(failedRequestHandler).not.toHaveBeenCalled();
    expect(await requestQueue.getRequest(uniqueKey)).toMatchObject({
        handledAt: expect.any(String),
        userData: { foo: 'bar' },
    });
});

test('works with a custom HttpClient', async () => {
    const results: string[] = [];

    const crawler = new HttpCrawler({
        maxRequestRetries: 0,
        requestHandler: async ({ body, sendRequest }) => {
            results.push(body as string);

            results.push(await (await sendRequest()).text());
        },
        httpClient: {
            async sendRequest(request: Request) {
                return new ResponseWithUrl('<html><head><title>Schmexample Domain</title></head></html>', {
                    url: request.url.toString(),
                    status: 200,
                    headers: { 'content-type': 'text/html; charset=utf-8' },
                });
            },
        },
    });

    await crawler.run([url]);

    expect(results[0].includes('Schmexample Domain')).toBeTruthy();
    expect(results[1].includes('Schmexample Domain')).toBeTruthy();
});

describe('stops the download of a body that is never read', () => {
    const signals = new Map<string, AbortSignal>();
    class CapturingHttpClient extends FetchHttpClient {
        protected override async fetch(request: Request, options?: RequestInit & CustomFetchOptions) {
            if (options?.signal) signals.set(new URL(request.url).pathname, options.signal);
            return super.fetch(request, options);
        }
    }

    beforeEach(() => {
        signals.clear();
    });

    test('for an unsupported content type', async () => {
        router.set('/unsupported-content-type', (req, res) => {
            res.setHeader('content-type', 'application/pdf');
            res.end(`%PDF-${'x'.repeat(100_000)}`);
        });

        const errors: string[] = [];
        const crawler = new HttpCrawler({
            maxRequestRetries: 0,
            httpClient: new CapturingHttpClient(),
            requestHandler: async () => {},
            failedRequestHandler: async (_context, error) => {
                errors.push(error.message);
            },
        });

        await crawler.run([`${url}/unsupported-content-type`, `${url}/hello.html`]);

        expect(errors).toHaveLength(1);
        expect(errors[0]).toMatch(/Skipping resource/);
        expect(signals.get('/unsupported-content-type')?.aborted).toBe(true);
        expect(signals.get('/hello.html')?.aborted).toBe(false);
    });

    test('when a post-navigation hook throws', async () => {
        router.set('/blocked', (req, res) => {
            res.setHeader('content-type', 'text/html');
            res.end(`<html><body>${'x'.repeat(100_000)}</body></html>`);
        });

        const errors: string[] = [];
        const crawler = new HttpCrawler({
            maxRequestRetries: 0,
            httpClient: new CapturingHttpClient(),
            postNavigationHooks: [
                ({ request }) => {
                    if (request.url.endsWith('/blocked')) throw new Error('Blocked');
                },
            ],
            requestHandler: async () => {},
            failedRequestHandler: async (_context, error) => {
                errors.push(error.message);
            },
        });

        await crawler.run([`${url}/blocked`, `${url}/hello.html`]);

        expect(errors).toEqual(['Blocked']);
        expect(signals.get('/blocked')?.aborted).toBe(true);
        expect(signals.get('/hello.html')?.aborted).toBe(false);
    });
});

test.each(['windows-1252', 'utf-8'])(
    'a %s page that outlasts the navigation timeout only times out',
    async (charset) => {
        // Sends its headers and the start of its body at once, then keeps sending for longer than the navigation timeout.
        router.set(`/slow-${charset}`, (req, res) => {
            res.setHeader('content-type', `text/html; charset=${charset}`);
            res.write('<html><head><title>Slow</title></head><body>');
            const more = setInterval(() => res.write('<p>more</p>'), 100);
            const end = setTimeout(() => res.end('</body></html>'), 5_000);
            res.on('close', () => {
                clearInterval(more);
                clearTimeout(end);
            });
        });

        const uncaught: unknown[] = [];
        const onUncaught = (error: unknown) => uncaught.push(error);
        process.on('uncaughtException', onUncaught);

        const errors: string[] = [];
        const handled: string[] = [];
        const crawler = new HttpCrawler({
            maxRequestRetries: 0,
            navigationTimeoutSecs: 1,
            requestHandler: async ({ request }) => {
                handled.push(new URL(request.url).pathname);
            },
            failedRequestHandler: async (_context, error) => {
                errors.push(error.message);
            },
        });

        try {
            await crawler.run([`${url}/slow-${charset}`, `${url}/hello.html`]);
            // The aborted download reports its error on a later tick.
            await sleep(200);
        } finally {
            process.off('uncaughtException', onUncaught);
        }

        expect(errors).toEqual(['Navigation timed out after 1 seconds.']);
        expect(handled).toEqual(['/hello.html']);
        expect(uncaught).toEqual([]);
    },
);

test('forwards the context proxyInfo url to the HttpClient', async () => {
    const proxyUrls: (string | undefined)[] = [];

    const crawler = new HttpCrawler({
        maxRequestRetries: 0,
        preNavigationHooks: [
            async (context) => {
                // You probably don't want this in real code - let `ProxyConfiguration` assign proxies via sessions.
                context.proxyInfo = { url: 'http://proxy.example.com:8000' } as ProxyInfo;
            },
        ],
        requestHandler: async () => {},
        httpClient: {
            async sendRequest(request: Request, options?: SendRequestOptions) {
                proxyUrls.push(options?.proxyUrl);
                return new ResponseWithUrl('<html></html>', {
                    url: request.url.toString(),
                    status: 200,
                    headers: { 'content-type': 'text/html; charset=utf-8' },
                });
            },
        },
    });

    await crawler.run([url]);

    expect(proxyUrls).toEqual(['http://proxy.example.com:8000']);
});

test('a 429 on a throttled domain paces the retry without spending it or the session', async () => {
    const hits: number[] = [];
    router.set('/429-then-ok', (req, res) => {
        hits.push(Date.now());
        if (hits.length === 1) {
            res.statusCode = 429;
            res.setHeader('retry-after', '1');
            res.end();
            return;
        }
        res.setHeader('content-type', 'text/html');
        res.end('<html><body>ok</body></html>');
    });

    const throttlingManager = new ThrottlingRequestManager({
        inner: await RequestQueue.open(),
        domains: ['127.0.0.1'],
    });

    const sessionPool = new SessionPool();
    const retiredSessions: string[] = [];
    const markedBad: string[] = [];

    const handled: string[] = [];
    const crawler = new HttpCrawler({
        requestManager: throttlingManager,
        sessionPool,
        maxRequestRetries: 0,
        preNavigationHooks: [
            async ({ session }) => {
                vitest.spyOn(session!, 'retire').mockImplementation(() => retiredSessions.push(session!.id));
                vitest.spyOn(session!, 'markBad').mockImplementation(() => markedBad.push(session!.id));
            },
        ],
        requestHandler: async ({ request }) => {
            handled.push(request.url);
        },
    });

    const stats = await crawler.run([`${url}/429-then-ok`]);

    // `maxRequestRetries: 0` would have failed the request outright had the 429 been charged as a retry.
    expect(handled).toHaveLength(1);
    expect(stats.requestsFailed).toBe(0);

    // The domain's `Retry-After` was honoured between the two attempts...
    expect(hits).toHaveLength(2);
    expect(hits[1] - hits[0]).toBeGreaterThanOrEqual(1000);

    // ...and the session came out untouched - a rate limit says nothing about it.
    expect(retiredSessions).toEqual([]);
    expect(markedBad).toEqual([]);
}, 30_000);

test('a domain that never stops rate-limiting shuts the crawl down instead of hanging', async () => {
    let hits = 0;
    router.set('/always-429', (req, res) => {
        hits++;
        res.statusCode = 429;
        res.end();
    });

    const crawler = new HttpCrawler({
        requestManager: new ThrottlingRequestManager({
            inner: await RequestQueue.open(),
            domains: ['127.0.0.1'],
            baseDelaySecs: 0.05,
            maxDelaySecs: 0.1,
            maxDomainStallSecs: 2,
        }),
        maxRequestRetries: 0,
        requestHandler: async () => {},
    });

    // Without the stall detector this never resolves - a throttled request costs no retries.
    await expect(crawler.run([`${url}/always-429`])).rejects.toThrow(PersistentRateLimitError);

    expect(hits).toBeGreaterThan(1);

    // The request is deliberately left queued, so a later run can pick it up if the rate limit lifts.
    expect(await crawler.getRequestManager().then((manager) => manager.getPendingCount())).toBe(1);
}, 30_000);

test('a domain is paced even when its requests come from the wrapped manager', async () => {
    let hits = 0;
    router.set('/from-a-list', (req, res) => {
        hits++;
        res.statusCode = 429;
        res.end();
    });

    const requestList = await RequestList.open(null, [`${url}/from-a-list`]);

    const crawler = new HttpCrawler({
        requestManager: new ThrottlingRequestManager({
            inner: await requestList.toTandem(await RequestQueue.open()),
            domains: ['127.0.0.1'],
            baseDelaySecs: 0.5,
            maxDelaySecs: 1,
            maxDomainStallSecs: 1,
        }),
        maxRequestRetries: 0,
        requestHandler: async () => {},
    });

    await expect(crawler.run()).rejects.toThrow(PersistentRateLimitError);

    // A handful of paced attempts, rather than one per turn of the task loop for as long as the crawl lives.
    expect(hits).toBeLessThan(10);
}, 30_000);

test('`keepAlive` outlives a domain that never stops rate-limiting', async () => {
    router.set('/always-429-keep-alive', (req, res) => {
        res.statusCode = 429;
        res.end();
    });

    const crawler = new HttpCrawler({
        requestManager: new ThrottlingRequestManager({
            inner: await RequestQueue.open(),
            domains: ['127.0.0.1'],
            baseDelaySecs: 0.05,
            maxDelaySecs: 0.1,
            maxDomainStallSecs: 0.5,
        }),
        keepAlive: true,
        maxRequestRetries: 0,
        requestHandler: async () => {},
    });

    const running = crawler.run([`${url}/always-429-keep-alive`]);

    // Several times the stall threshold - long enough that the shutdown would have fired by now.
    const outcome = await Promise.race([
        running.then(
            () => 'shut down',
            () => 'threw',
        ),
        sleep(3000).then(() => 'still running' as const),
    ]);

    expect(outcome).toBe('still running');

    await crawler.teardown();
    await running;
}, 30_000);

test('a 429 on a request taken from a `requestList` is paced too', async () => {
    const hits: number[] = [];
    router.set('/429-then-ok-from-list', (req, res) => {
        hits.push(Date.now());
        if (hits.length === 1) {
            res.statusCode = 429;
            res.setHeader('retry-after', '1');
            res.end();
            return;
        }
        res.setHeader('content-type', 'text/html');
        res.end('<html><body>ok</body></html>');
    });

    const handled: string[] = [];
    const requestList = await RequestList.open(null, [`${url}/429-then-ok-from-list`]);
    const throttler = new ThrottlingRequestManager({
        inner: await RequestQueue.open(),
        domains: ['127.0.0.1'],
    });

    const crawler = new HttpCrawler({
        // The tandem forwards the 429 to the pacer nested inside it, so a request transferred out of the
        // list is backed off rather than handed straight back to the handler.
        requestManager: await requestList.toTandem(throttler),
        maxRequestRetries: 0,
        requestHandler: async ({ request }) => {
            handled.push(request.url);
        },
    });

    const stats = await crawler.run();

    // `maxRequestRetries: 0` would have failed the request outright had the 429 been charged as a retry.
    expect(handled).toEqual([`${url}/429-then-ok-from-list`]);
    expect(stats.requestsFailed).toBe(0);

    expect(hits).toHaveLength(2);
    expect(hits[1] - hits[0]).toBeGreaterThanOrEqual(1000);
}, 30_000);

test('an unthrottled 429 is handled like any other response, with a single warning', async () => {
    let hits = 0;
    router.set('/429-unthrottled', (req, res) => {
        hits++;
        res.statusCode = 429;
        res.end();
    });

    const crawler = new HttpCrawler({
        maxRequestRetries: 0,
        requestHandler: async () => {},
    });

    const warning = vitest.spyOn(crawler.log, 'warning').mockImplementation(() => {});

    const stats = await crawler.run([`${url}/429-unthrottled`]);

    // No pacer, so the 429 stays a plain blocked response and costs the request its only retry.
    expect(stats.requestsFailed).toBe(1);
    expect(hits).toBe(1);

    const rateLimitWarnings = warning.mock.calls.filter(([message]) => message.includes('HTTP 429'));
    expect(rateLimitWarnings).toHaveLength(1);
    expect(rateLimitWarnings[0][0]).toMatch(/`sameDomainDelaySecs`.*`ThrottlingRequestManager`/s);
}, 30_000);
