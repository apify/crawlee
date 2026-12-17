import type { IncomingHttpHeaders, Server } from 'node:http';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';

import { KeyValueStore, launchPuppeteer, puppeteerUtils, Request } from '@crawlee/puppeteer';
import type { Dictionary } from '@crawlee/utils';
// @ts-ignore This only throws when compiled against puppeteer 25+ (ESM only), we only import types, so its alllll gooooood
import type { Browser, Page, ResponseForRequest } from 'puppeteer';

import log from '@apify/log';

import { runExampleComServer } from '../shared/_helper';
import { MemoryStorageEmulator } from '../shared/MemoryStorageEmulator';

const launchContext = { launchOptions: { headless: true } };

let port: number;
let server: Server;
let serverAddress = 'http://localhost:';

beforeAll(async () => {
    [server, port] = await runExampleComServer();
    serverAddress += port;
});

afterAll(() => {
    server.close();
});

describe('puppeteerUtils', () => {
    let ll: number;
    const localStorageEmulator = new MemoryStorageEmulator();

    beforeAll(async () => {
        ll = log.getLevel();
        log.setLevel(log.LEVELS.ERROR);
    });

    beforeEach(async () => {
        await localStorageEmulator.init();
    });

    afterAll(async () => {
        log.setLevel(ll);
        await localStorageEmulator.destroy();
    });

    describe('with %s', () => {
        test('injectFile()', async () => {
            const browser2 = await launchPuppeteer(launchContext);
            const survive = async (browser: Browser) => {
                // Survive navigations
                const page = await browser.newPage();
                // @ts-expect-error
                let result = await page.evaluate(() => window.injectedVariable === 42);
                expect(result).toBe(false);
                await puppeteerUtils.injectFile(page, path.join(__dirname, '..', 'shared', 'data', 'inject_file.txt'), {
                    surviveNavigations: true,
                });
                // @ts-expect-error
                result = await page.evaluate(() => window.injectedVariable);
                expect(result).toBe(42);
                await page.goto('about:chrome');
                // @ts-expect-error
                result = await page.evaluate(() => window.injectedVariable);
                expect(result).toBe(42);
                await page.goto(serverAddress);
                // @ts-expect-error
                result = await page.evaluate(() => window.injectedVariable);
                expect(result).toBe(42);
            };
            const remove = async (browser: Browser) => {
                // Remove with navigations
                const page = await browser.newPage();
                // @ts-expect-error
                let result = await page.evaluate(() => window.injectedVariable === 42);
                expect(result).toBe(false);
                await page.goto('about:chrome');
                // @ts-expect-error
                result = await page.evaluate(() => window.injectedVariable === 42);
                expect(result).toBe(false);
                await puppeteerUtils.injectFile(page, path.join(__dirname, '..', 'shared', 'data', 'inject_file.txt'));
                // @ts-expect-error
                result = await page.evaluate(() => window.injectedVariable);
                expect(result).toBe(42);
                await page.goto(serverAddress);
                // @ts-expect-error
                result = await page.evaluate(() => window.injectedVariable === 42);
                expect(result).toBe(false);
            };
            try {
                await Promise.all([survive(browser2), remove(browser2)]);
            } finally {
                await browser2.close();
            }
        });

        test('injectJQuery()', async () => {
            const browser = await launchPuppeteer(launchContext);

            try {
                const page = await browser.newPage();
                await page.goto('about:blank');

                // NOTE: Chrome already defines window.$ as alias to document.querySelector(),
                // (https://developers.google.com/web/tools/chrome-devtools/console/command-line-reference#queryselector)
                const result1 = await page.evaluate(() => {
                    return {
                        // @ts-expect-error
                        isDefined: window.jQuery !== undefined,
                    };
                });
                expect(result1).toEqual({
                    isDefined: false,
                });

                await puppeteerUtils.injectJQuery(page);
                const result2 = await page.evaluate(() => {
                    /* global $ */
                    return {
                        // @ts-expect-error
                        isDefined: window.jQuery === window.$,
                        // @ts-expect-error
                        text: $('h1').text(),
                    };
                });
                expect(result2).toEqual({
                    isDefined: true,
                    text: '',
                });

                await page.reload();

                const result3 = await page.evaluate(() => {
                    return {
                        // @ts-expect-error
                        isDefined: window.jQuery === window.$,
                        // @ts-expect-error
                        text: $('h1').text(),
                    };
                });
                expect(result3).toEqual({
                    isDefined: true,
                    text: '',
                });
            } finally {
                await browser.close();
            }
        });

        test('parseWithCheerio() works', async () => {
            const browser = await launchPuppeteer(launchContext);

            try {
                const page = await browser.newPage();
                await page.goto(serverAddress);

                const $ = await puppeteerUtils.parseWithCheerio(page);

                const title = $('h1').text().trim();
                expect(title).toBe('Example Domain');
            } finally {
                await browser.close();
            }
        });

        test('parseWithCheerio() iframe expansion works', async () => {
            const browser = await launchPuppeteer(launchContext);

            try {
                const page = await browser.newPage();
                // Same page as `/special/outside-iframe`, served with a Trusted Types CSP.
                await page.goto(new URL('/special/outside-iframe-csp', serverAddress).toString());

                const $ = await puppeteerUtils.parseWithCheerio(page);

                const headings = $('h1')
                    .map((_, el) => $(el).text())
                    .get();

                const titles = $('title')
                    .map((_, el) => $(el).text())
                    .get();

                expect(titles).toEqual(['Outside iframe title']);
                expect(headings).toEqual(['Outside iframe', 'In iframe']);
                // The page itself stays as it was.
                expect(await page.$$('.crawlee-iframe-replacement')).toHaveLength(0);
            } finally {
                await browser.close();
            }
        });

        test('parseWithCheerio() iframe expansion skips iframes inside <template>', async () => {
            const browser = await launchPuppeteer(launchContext);

            try {
                const page = await browser.newPage();
                await page.goto(new URL('/special/outside-iframe', serverAddress).toString());
                await page.evaluate(() => {
                    document.body.insertAdjacentHTML('afterbegin', '<template><p><iframe></iframe></p></template>');
                });

                const $ = await puppeteerUtils.parseWithCheerio(page);

                expect($('template').html()).toBe('<p><iframe></iframe></p>');
                expect($('.crawlee-iframe-replacement h1').text()).toBe('In iframe');
            } finally {
                await browser.close();
            }
        });

        describe('parseWithCheerio() shadow root expansion works', () => {
            let browser: Browser;
            beforeAll(async () => {
                browser = await launchPuppeteer(launchContext);
            });
            afterAll(async () => {
                await browser.close();
            });

            test('no expansion with ignoreShadowRoots: true', async () => {
                const page = await browser.newPage();
                await page.goto(`${serverAddress}/special/shadow-root`);
                const result = await puppeteerUtils.parseWithCheerio(page, true);

                const text = result('body').text().trim();
                expect([...text.matchAll(/\[GOOD\]/g)]).toHaveLength(0);
                expect([...text.matchAll(/\[BAD\]/g)]).toHaveLength(0);
            });

            test('expansion works', async () => {
                const page = await browser.newPage();
                await page.goto(`${serverAddress}/special/shadow-root`);
                const result = await puppeteerUtils.parseWithCheerio(page);

                const text = result('body').text().trim();
                expect([...text.matchAll(/\[GOOD\]/g)]).toHaveLength(2);
                expect([...text.matchAll(/\[BAD\]/g)]).toHaveLength(0);
            });

            test('expansion works with Trusted Types CSP and leaves the page as it was', async () => {
                const page = await browser.newPage();
                await page.goto(`${serverAddress}/special/shadow-root-csp`);
                const result = await puppeteerUtils.parseWithCheerio(page);

                expect(result('#open-container').text()).toContain('[GOOD] This is inside the OPEN shadow DOM.');
                expect(await page.$eval('#open-container', (el) => el.children.length)).toBe(0);
            });

            test('expansion keeps the light DOM content of a shadow host', async () => {
                const page = await browser.newPage();
                await page.goto(`${serverAddress}/special/shadow-root`);
                await page.evaluate(() => {
                    const host = document.createElement('div');
                    host.id = 'host';
                    host.append(Object.assign(document.createElement('span'), { textContent: 'light' }));
                    host.attachShadow({ mode: 'open' }).append(
                        Object.assign(document.createElement('p'), { textContent: 'shadow' }),
                    );
                    document.body.append(host);
                });
                const result = await puppeteerUtils.parseWithCheerio(page);

                expect(result('#host').html()).toBe('<span>light</span><p>shadow</p>');
            });
        });

        describe('blockRequests()', () => {
            let browser: Browser = null as any;
            beforeAll(async () => {
                browser = await launchPuppeteer(launchContext);
            });
            afterAll(async () => {
                await browser.close();
            });

            test('works with default values', async () => {
                const loadedUrls: string[] = [];

                const page = await browser.newPage();
                await puppeteerUtils.blockRequests(page);
                page.on('response', (response) => loadedUrls.push(response.url()));
                await page.goto(`${serverAddress}/special/resources`, { waitUntil: 'load' });
                expect(loadedUrls).toEqual([`${serverAddress}/special/resources`, `${serverAddress}/script.js`]);
            });

            test('works with overridden values', async () => {
                const loadedUrls: string[] = [];

                const page = await browser.newPage();
                await puppeteerUtils.blockRequests(page, {
                    urlPatterns: ['.css'],
                });
                page.on('response', (response) => loadedUrls.push(response.url()));
                await page.goto(`${serverAddress}/special/resources`, { waitUntil: 'networkidle0' });

                expect(loadedUrls).toEqual(
                    expect.arrayContaining([
                        `${serverAddress}/image.png`,
                        `${serverAddress}/script.js`,
                        `${serverAddress}/image.gif`,
                    ]),
                );
            });

            test('blockResources() supports default values', async () => {
                const loadedUrls: string[] = [];

                const page = await browser.newPage();
                await puppeteerUtils.blockResources(page);
                page.on('response', (response) => loadedUrls.push(response.url()));
                await page.goto(`${serverAddress}/special/resources`, { waitUntil: 'load' });

                expect(loadedUrls).toEqual(expect.arrayContaining([`${serverAddress}/script.js`]));
            });

            test('blockResources() supports nondefault values', async () => {
                const loadedUrls: string[] = [];

                const page = await browser.newPage();
                await puppeteerUtils.blockResources(page, ['script']);
                page.on('response', (response) => loadedUrls.push(response.url()));
                await page.goto(`${serverAddress}/special/resources`, { waitUntil: 'load' });

                expect(loadedUrls).toEqual(
                    expect.arrayContaining([`${serverAddress}/style.css`, `${serverAddress}/image.png`]),
                );
            });
        });

        test('supports cacheResponses()', async () => {
            const browser = await launchPuppeteer(launchContext);
            const cache: Dictionary<Partial<ResponseForRequest>> = {};

            const getResourcesLoadedFromWiki = async () => {
                let downloadedBytes = 0;
                const page = await browser.newPage();
                page.setDefaultNavigationTimeout(0);
                // Cache all javascript files, png files and svg files
                await puppeteerUtils.cacheResponses(page, cache, ['.js', /.+\.png/i, /.+\.svg/i]);
                page.on('response', async (response) => {
                    if (cache[response.url()]) return;
                    try {
                        const buffer = await response.buffer();
                        downloadedBytes += buffer.byteLength;
                    } catch (e) {
                        // do nothing
                    }
                });
                await page.goto(`${serverAddress}/cacheable`, { waitUntil: 'networkidle0', timeout: 60e3 });
                await page.close();
                return downloadedBytes;
            };

            try {
                const bytesDownloadedOnFirstRun = await getResourcesLoadedFromWiki();
                const bytesDownloadedOnSecondRun = await getResourcesLoadedFromWiki();
                expect(bytesDownloadedOnSecondRun).toBeLessThan(bytesDownloadedOnFirstRun);
            } finally {
                await browser.close();
            }
        });

        test('cacheResponses() throws when rule with invalid type is provided', async () => {
            const mockedPage = {
                setRequestInterception: () => {},
                on: () => {},
            };

            const testRuleType = async (value: string | RegExp) => {
                try {
                    await puppeteerUtils.cacheResponses(mockedPage as any, {}, [value]);
                } catch (error) {
                    // this is valid path for this test
                    return;
                }

                expect(`Rule '${value}' should have thrown error`).toBe('');
            };

            // @ts-expect-error
            await testRuleType(0);
            // @ts-expect-error
            await testRuleType(1);
            // @ts-expect-error
            await testRuleType(null);
            // @ts-expect-error
            await testRuleType([]);
            // @ts-expect-error
            await testRuleType(['']);
            // @ts-expect-error
            await testRuleType(() => {});
        });

        test('compileScript() works', async () => {
            const { compileScript } = puppeteerUtils;
            const scriptStringGood = 'await page.goto("about:blank"); return await page.content();';
            const scriptStringBad = 'for const while';
            const script = compileScript(scriptStringGood);

            expect(typeof script).toBe('function');
            expect(script.toString()).toEqual(`async ({ page, request }) => {${scriptStringGood}}`);

            try {
                compileScript(scriptStringBad);
                throw new Error('Should fail.');
            } catch (err) {
                // TODO figure out why the err.message comes out empty in the logs.
                expect((err as Error).message).toMatch(/Unexpected token '?const'?/);
            }
            const browser = await launchPuppeteer(launchContext);
            try {
                const page = await browser.newPage();
                const content = await script({ page } as any);
                expect(typeof content).toBe('string');
                expect(content).toBe('<html><head></head><body></body></html>');
            } finally {
                await browser.close();
            }
        });

        test('gotoExtended() works', async () => {
            const browser = await launchPuppeteer(launchContext);

            try {
                const page = await browser.newPage();
                const request = new Request({
                    url: `${serverAddress}/special/getDebug`,
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json; charset=utf-8',
                        'User-Agent': 'Demo UA',
                    },
                    payload: '{ "foo": "bar" }',
                });

                const response = await puppeteerUtils.gotoExtended(page, request, { waitUntil: 'networkidle' });

                const { method, headers, bodyLength } = JSON.parse(await response!.text());
                expect(method).toBe('POST');
                expect(bodyLength).toBe(16);
                expect(headers['content-type']).toBe('application/json; charset=utf-8');
                expect(headers['user-agent']).toBe('Demo UA');
            } finally {
                await browser.close();
            }
        });

        test('gotoExtended() applies headers natively for GET requests without a payload', async () => {
            const browser = await launchPuppeteer(launchContext);

            try {
                const page = await browser.newPage();
                const interceptionSpy = vitest.spyOn(page, 'setRequestInterception');
                const deprecatedSpy = vitest.spyOn(log, 'deprecated');

                const request = new Request({
                    url: `${serverAddress}/special/getDebug`,
                    headers: {
                        'User-Agent': 'Demo UA',
                    },
                });

                const response = await puppeteerUtils.gotoExtended(page, request, { waitUntil: 'networkidle' });

                const { method, headers } = JSON.parse(await response!.text());
                expect(method).toBe('GET');
                expect(headers['user-agent']).toBe('Demo UA');
                expect(interceptionSpy).not.toHaveBeenCalled();
                expect(deprecatedSpy).not.toHaveBeenCalled();
            } finally {
                await browser.close();
            }
        });

        test('gotoExtended() scopes GET headers to the navigation request', async () => {
            const received: Record<string, IncomingHttpHeaders> = {};
            const echoServer = createServer((req, res) => {
                received[req.url!] = req.headers;
                if (req.url === '/redirect') {
                    res.writeHead(302, { 'location': '/page', 'set-cookie': 'auth=ok' }).end();
                    return;
                }
                res.setHeader('content-type', 'text/html');
                res.end(req.url === '/page' ? '<img src="/image"><script>fetch("/fetch")</script>' : '');
            });
            await new Promise<void>((resolve) => echoServer.listen(0, resolve));
            const browser = await launchPuppeteer(launchContext);

            try {
                const page = await browser.newPage();
                const request = new Request({
                    url: `http://localhost:${(echoServer.address() as AddressInfo).port}/redirect`,
                    headers: {
                        'X-Custom': 'foo',
                        'User-Agent': 'Demo UA',
                        'Sec-CH-UA-Platform': '"Demo"',
                        'Accept-Language': 'cs',
                        Cookie: 'lang=cs',
                    },
                });

                await puppeteerUtils.gotoExtended(page, request, { waitUntil: 'networkidle' });

                for (const pathname of ['/redirect', '/page']) {
                    expect(received[pathname]).toMatchObject({ 'x-custom': 'foo', 'user-agent': 'Demo UA' });
                    // The custom headers extend those sent by the browser.
                    expect(received[pathname].accept).toContain('text/html');
                }

                // The `Cookie` header must not replace the cookies stored in the browser.
                expect(received['/page'].cookie).toContain('auth=ok');

                for (const pathname of ['/image', '/fetch']) {
                    expect(received[pathname]['x-custom']).toBeUndefined();
                    expect(received[pathname]['user-agent']).toBe('Demo UA');
                    expect(received[pathname]['sec-ch-ua-platform']).toBe('"Demo"');
                    expect(received[pathname]['accept-language']).toBe('cs');
                }
            } finally {
                await browser.close();
                echoServer.close();
            }
        }, 60_000);

        test('gotoExtended() keeps native request interception working for GET requests with headers', async () => {
            const browser = await launchPuppeteer(launchContext);

            try {
                const page = await browser.newPage();
                const intercepted: string[] = [];
                await page.setRequestInterception(true);
                page.on('request', async (interceptedRequest) => {
                    intercepted.push(new URL(interceptedRequest.url()).pathname);
                    await interceptedRequest.continue();
                });
                const request = new Request({
                    url: `${serverAddress}/special/getDebug`,
                    headers: { 'X-Custom': 'foo' },
                });

                const response = await puppeteerUtils.gotoExtended(page, request);
                const { headers } = JSON.parse(await response!.text());
                expect(headers['x-custom']).toBe('foo');

                // The interception stays enabled, but the headers do not apply to later navigations.
                intercepted.length = 0;
                const nextResponse = await page.goto(`${serverAddress}/special/getDebug`);
                const { headers: nextHeaders } = JSON.parse(await nextResponse!.text());
                expect(nextHeaders['x-custom']).toBeUndefined();
                expect(intercepted).toContain('/special/getDebug');
            } finally {
                await browser.close();
            }
        }, 60_000);

        test('gotoExtended() sends GET headers after a timed out navigation', async () => {
            const stuckServer = createServer((req, res) => {
                if (req.url !== '/stuck') res.end(String(req.headers['x-custom']));
            });
            await new Promise<void>((resolve) => stuckServer.listen(0, resolve));
            const { port: stuckPort } = stuckServer.address() as AddressInfo;
            const browser = await launchPuppeteer(launchContext);

            try {
                const page = await browser.newPage();
                await expect(page.goto(`http://localhost:${stuckPort}/stuck`, { timeout: 1_000 })).rejects.toThrow(
                    /timeout/i,
                );

                const request = new Request({
                    url: `http://localhost:${stuckPort}/page`,
                    headers: { 'X-Custom': 'foo' },
                });
                const response = await puppeteerUtils.gotoExtended(page, request, { timeout: 5_000 });
                expect(await response!.text()).toBe('foo');
            } finally {
                await browser.close();
                stuckServer.close();
            }
        }, 20_000);

        test('gotoExtended() keeps browser cookies for GET requests without CDP', async () => {
            const browser = await launchPuppeteer(launchContext);

            try {
                const page = await browser.newPage();
                await page.setCookie({ name: 'auth', value: 'ok', url: serverAddress });
                // Firefox does not support CDP.
                page.createCDPSession = async () => {
                    throw new Error('Not supported');
                };
                const request = new Request({
                    url: `${serverAddress}/special/getDebug`,
                    headers: { 'X-Custom': 'foo', 'User-Agent': 'Demo UA', Cookie: 'lang=cs' },
                });

                const response = await puppeteerUtils.gotoExtended(page, request);
                const { headers } = JSON.parse(await response!.text());
                expect(headers).toMatchObject({ 'x-custom': 'foo', 'user-agent': 'Demo UA', cookie: 'auth=ok' });
            } finally {
                await browser.close();
            }
        }, 60_000);

        test('gotoExtended() fails right away on headers refused by the browser', async () => {
            const browser = await launchPuppeteer(launchContext);

            try {
                const page = await browser.newPage();
                const request = new Request({
                    url: `${serverAddress}/special/getDebug`,
                    headers: { 'Content-Length': '5' },
                });

                await expect(puppeteerUtils.gotoExtended(page, request, { timeout: 5_000 })).rejects.toThrow(
                    /net::ERR_/,
                );
            } finally {
                await browser.close();
            }
        }, 60_000);

        test('gotoExtended() rejects invalid headers instead of hanging', async () => {
            const browser = await launchPuppeteer(launchContext);

            try {
                const page = await browser.newPage();
                const request = new Request({
                    url: `${serverAddress}/special/getDebug`,
                    headers: { 'X-Custom': 'foo\nbar' },
                });

                await expect(puppeteerUtils.gotoExtended(page, request)).rejects.toThrow(/invalid character/i);
            } finally {
                await browser.close();
            }
        }, 60_000);

        describe('infiniteScroll()', () => {
            function isAtBottom() {
                return window.innerHeight + window.pageYOffset >= document.body.offsetHeight;
            }

            let browser: Browser;
            beforeAll(async () => {
                browser = await launchPuppeteer({ launchOptions: { headless: true } });
            });
            afterAll(async () => {
                await browser.close();
            });

            let page: Page;
            beforeEach(async () => {
                page = await browser.newPage();
                let count = 0;
                const content = Array(1000)
                    .fill(null)
                    .map(() => {
                        return `<div style="border: 1px solid black">Div number: ${count++}</div>`;
                    });
                const contentHTML = `<html><body>${content}</body></html>`;
                await page.setContent(contentHTML);
            });
            afterEach(async () => {
                await page.close();
            });

            test('works', async () => {
                const before = await page.evaluate(isAtBottom);
                expect(before).toBe(false);

                await puppeteerUtils.infiniteScroll(page, { waitForSecs: 0 });

                const after = await page.evaluate(isAtBottom);
                expect(after).toBe(true);
            });

            test('maxScrollHeight works', async () => {
                const before = await page.evaluate(isAtBottom);
                expect(before).toBe(false);

                await puppeteerUtils.infiniteScroll(page, {
                    waitForSecs: Infinity,
                    maxScrollHeight: 1000,
                    stopScrollCallback: async () => true,
                });

                const after = await page.evaluate(isAtBottom);
                // It scrolls to the bottom in the first scroll so this is correct.
                // The test passes because the Infinite waitForSecs is broken by the height requirement.
                // If it didn't, the test would time out.
                expect(after).toBe(true);
            });

            test('stopScrollCallback works', async () => {
                const before = await page.evaluate(isAtBottom);
                expect(before).toBe(false);

                await puppeteerUtils.infiniteScroll(page, {
                    waitForSecs: Infinity,
                    stopScrollCallback: async () => true,
                });

                const after = await page.evaluate(isAtBottom);
                expect(after).toBe(true);
            });
        });

        it('saveSnapshot() works', async () => {
            const openKVSSpy = vitest.spyOn(KeyValueStore, 'open');
            const browser = await launchPuppeteer(launchContext);

            try {
                const page = await browser.newPage();
                const contentHTML =
                    '<html><head></head><body><div style="border: 1px solid black">Div number: 1</div></body></html>';
                await page.setContent(contentHTML);

                const screenshot = await page.screenshot({ fullPage: true, type: 'jpeg', quality: 60 });

                // Test saving both image and html
                const object = { setValue: vitest.fn() };
                openKVSSpy.mockResolvedValue(object as any);
                await puppeteerUtils.saveSnapshot(page, {
                    key: 'TEST',
                    keyValueStoreName: 'TEST-STORE',
                    screenshotQuality: 60,
                });

                expect(object.setValue).toBeCalledWith('TEST.jpg', screenshot, { contentType: 'image/jpeg' });
                expect(object.setValue).toBeCalledWith('TEST.html', contentHTML, { contentType: 'text/html' });
                object.setValue.mockReset();

                // Test saving only image
                await puppeteerUtils.saveSnapshot(page, { saveHtml: false });

                // Default quality is 50
                const screenshot2 = await page.screenshot({ fullPage: true, type: 'jpeg', quality: 50 });
                expect(object.setValue).toBeCalledWith('SNAPSHOT.jpg', screenshot2, { contentType: 'image/jpeg' });
            } finally {
                await browser.close();
            }
        });
    });
});
