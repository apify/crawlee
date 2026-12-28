import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import { createServer as createHttpsServer } from 'node:https';
import type { AddressInfo } from 'node:net';
import { Duplex, finished, pipeline as pipelineWithCallbacks, Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { ReadableStream } from 'node:stream/web';
import { setTimeout } from 'node:timers/promises';

import type { FileDownloadOptions } from '@crawlee/http';
import { FileDownload } from '@crawlee/http';
import { FetchHttpClient } from '@crawlee/http-client';
import express from 'express';
import { generate } from 'selfsigned';
import { startExpressAppPromise } from '../../shared/_helper.js';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';

class ReadableStreamGenerator {
    static async #generateRandomData(size: number, seed: number): Promise<Uint8Array> {
        const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        const array = new Uint8Array(size);
        for (let i = 0; i < size; i++) {
            // eslint-disable-next-line no-bitwise
            seed = Math.imul(48271, seed) | (0 % 2147483647);
            array[i] = chars.charCodeAt(seed % chars.length);
        }
        return array;
    }

    static getReadableStream(size: number, seed: number, throttle = 0): ReadableStream {
        let bytesRead = 0;
        const stream = new ReadableStream({
            start: async (controller) => {
                while (bytesRead < size) {
                    const chunkSize = Math.min(size - bytesRead, 1024);
                    const chunk = await this.#generateRandomData(chunkSize, seed);
                    bytesRead += chunk.length;
                    controller.enqueue(chunk);

                    if (throttle > 0) {
                        await setTimeout(throttle);
                    }
                }
                controller.close();
            },
        });

        return stream;
    }

    static async getUint8Array(size: number, seed: number) {
        const stream = this.getReadableStream(size, seed);
        const chunks: Uint8Array = new Uint8Array(size);
        let offset = 0;
        for await (const chunk of stream) {
            chunks.set(chunk, offset);
            offset += chunk.length;
        }
        return chunks;
    }
}

let url = 'http://localhost';
let httpsUrl = 'https://localhost';
let server: Server;
let httpsServer: Server;
const statusHits = new Map<string, number>();
let openEndlessErrors = 0;
beforeAll(async () => {
    const app = express();

    app.get('/file', async (req, res) => {
        const reqUrl = new URL(req.url, 'http://localhost');

        const size = Number(reqUrl.searchParams.get('size') ?? 1024);
        const seed = Number(reqUrl.searchParams.get('seed') ?? 123);
        const throttle = Number(reqUrl.searchParams.get('throttle') ?? 0);

        const stream = ReadableStreamGenerator.getReadableStream(size, seed, throttle);

        res.setHeader('content-type', 'application/octet-stream');
        await pipeline(stream, res);

        res.end();
    });

    app.get('/redirect-to-file', (_req, res) => {
        res.redirect(302, '/file?size=16&seed=789');
    });

    // Answers with the first status, then with the next one on every retry.
    app.get('/statuses/:id/:statuses', (req, res) => {
        const statuses = req.params.statuses.split(',').map(Number);
        const hit = statusHits.get(req.params.id) ?? 0;
        statusHits.set(req.params.id, hit + 1);
        res.status(statuses[Math.min(hit, statuses.length - 1)]).send('<h1>Error page</h1>');
    });

    app.get('/endless-error', (_req, res) => {
        openEndlessErrors++;
        res.on('close', () => openEndlessErrors--);
        const write = () => {
            while (!res.destroyed && res.write(Buffer.alloc(64 * 1024)));
        };
        res.status(500).on('drain', write);
        write();
    });

    server = await startExpressAppPromise(app, 0);
    url = `http://localhost:${(server.address() as AddressInfo).port}`;

    const pems = await generate([{ name: 'commonName', value: 'localhost' }], { keyType: 'ec' });
    httpsServer = createHttpsServer({ key: pems.private, cert: pems.cert }, app);
    await new Promise<void>((done) => httpsServer.listen(0, done));
    httpsUrl = `https://localhost:${(httpsServer.address() as AddressInfo).port}`;
});

afterAll(async () => {
    server.close();
    httpsServer.close();
});

test('requestHandler - reading bytes synchronously', async () => {
    const results: Uint8Array[] = [];

    const crawler = new FileDownload({
        maxRequestRetries: 0,
        requestHandler: async ({ response }) => {
            results.push(await response.bytes());
        },
    });

    const fileUrl = new URL('/file?size=1024&seed=123', url).toString();

    const stats = await crawler.run([fileUrl]);

    expect(stats.requestsFailed).toBe(0);
    expect(results).toHaveLength(1);
    expect(results[0].length).toBe(1024);
    expect(results[0]).toEqual(await ReadableStreamGenerator.getUint8Array(1024, 123));
});

test('requestHandler - streaming response body', async () => {
    let result: Uint8Array = new Uint8Array();

    const crawler = new FileDownload({
        maxRequestRetries: 0,
        requestHandler: async ({ response }) => {
            for await (const chunk of response.body ?? []) {
                result = new Uint8Array([...result, ...chunk]);
            }
        },
    });

    const fileUrl = new URL('/file?size=1024&seed=456', url).toString();

    const stats = await crawler.run([fileUrl]);

    expect(stats.requestsFailed).toBe(0);
    expect(result.length).toBe(1024);
    expect(result).toEqual(await ReadableStreamGenerator.getUint8Array(1024, 456));
});

test('requestHandler receives response', async () => {
    const fileUrl = new URL('/file?size=1024&seed=321', url).toString();

    const crawler = new FileDownload({
        maxRequestRetries: 0,
        requestHandler: async ({ response }) => {
            expect(response?.headers.get('content-type')).toBe('application/octet-stream');
            expect(response?.status).toBe(200);
            expect(response?.statusText).toBe('OK');
            expect(response?.url).toBe(fileUrl);
        },
    });

    const stats = await crawler.run([fileUrl]);

    expect(stats.requestsFailed).toBe(0);
});

test('keeps the requested URL and sets loadedUrl to the redirect target', async () => {
    const redirectUrl = new URL('/redirect-to-file', url).toString();
    const fileUrl = new URL('/file?size=16&seed=789', url).toString();
    const requests: { url: string; loadedUrl: string }[] = [];

    const crawler = new FileDownload({
        maxRequestRetries: 0,
        requestHandler: async ({ request }) => {
            requests.push({ url: request.url, loadedUrl: request.loadedUrl });
        },
    });

    const stats = await crawler.run([redirectUrl]);

    expect(stats.requestsFailed).toBe(0);
    expect(requests).toEqual([{ url: redirectUrl, loadedUrl: fileUrl }]);
});

const httpClients = [
    ['fetch', () => new FetchHttpClient()],
    ['the default client', () => undefined],
] as const;

/** Downloads `/statuses/<statuses>` and returns the statuses that reached the request handler. */
async function downloadStatuses(statuses: string, options: FileDownloadOptions = {}) {
    const handled: number[] = [];
    const crawler = new FileDownload({
        maxRequestRetries: 1,
        ...options,
        requestHandler: async ({ response }) => {
            handled.push(response.status);
        },
    });
    const stats = await crawler.run([new URL(`/statuses/${randomUUID()}/${statuses}`, url).toString()]);

    return { handled, failed: stats.requestsFailed };
}

test.each([500, 503, 401, 403, 429])('retries a download that answers with %i', async (status) => {
    expect(await downloadStatuses(`${status},200`)).toEqual({ handled: [200], failed: 0 });
    expect(await downloadStatuses(`${status}`)).toEqual({ handled: [], failed: 1 });
});

test('retries a blocked download with `retryOnBlocked`', async () => {
    expect(await downloadStatuses('403,200', { retryOnBlocked: true })).toEqual({ handled: [200], failed: 0 });
});

test('respects the status code options', async () => {
    expect(await downloadStatuses('404')).toEqual({ handled: [404], failed: 0 });
    expect(await downloadStatuses('404', { additionalHttpErrorStatusCodes: [404] })).toEqual({
        handled: [],
        failed: 1,
    });
    expect(await downloadStatuses('500', { ignoreHttpErrorStatusCodes: [500] })).toEqual({
        handled: [500],
        failed: 0,
    });
    expect(await downloadStatuses('403', { blockedStatusCodes: [] })).toEqual({ handled: [403], failed: 0 });
});

test('backs off from a rate-limited domain without using up retries', async () => {
    const result = await downloadStatuses('429,200', { maxRequestRetries: 0, sameDomainDelaySecs: 0.01 });

    expect(result).toEqual({ handled: [200], failed: 0 });
});

test('passes the error response to the error handlers', async () => {
    const statuses: (number | undefined)[] = [];
    const errorHandler: FileDownloadOptions['errorHandler'] = async ({ response }) => {
        statuses.push(response?.status);
    };

    await downloadStatuses('500,403', { errorHandler, failedRequestHandler: errorHandler });

    expect(statuses).toEqual([500, 403]);
});

test.each(httpClients)('closes the connections of rejected downloads (%s)', async (_name, httpClient) => {
    const crawler = new FileDownload({
        maxRequestRetries: 0,
        httpClient: httpClient(),
        requestHandler: async () => {},
    });

    const stats = await crawler.run(Array.from({ length: 20 }, (_, i) => `${url}/endless-error?${i}`));

    expect(stats.requestsFailed).toBe(20);
    await vi.waitFor(() => expect(openEndlessErrors).toBe(0), 5_000);
});

test('crawler waits for the stream to be consumed', async () => {
    const bufferingStream = new Duplex({
        read() {},
        write(chunk, _encoding, callback) {
            this.push(chunk);
            callback();
        },
    });

    // Use FetchHttpClient so response.body is a real streaming ReadableStream
    // (the default GotScrapingHttpClient buffers the entire response, making
    // the body complete instantly and the test a no-op).
    const crawler = new FileDownload({
        maxRequestRetries: 0,
        httpClient: new FetchHttpClient(),
        requestHandler: async ({ response }) => {
            pipelineWithCallbacks(response.body ?? ReadableStream.from([]), bufferingStream, (err) => {
                if (!err) {
                    bufferingStream.push(null);
                    bufferingStream.end();
                } else {
                    bufferingStream.destroy(err);
                }
            });
        },
    });

    // waits for a second after every kilobyte sent.
    const fileUrl = new URL(`/file?size=${5 * 1024}&seed=789&throttle=1000`, url).toString();
    const stats = await crawler.run([fileUrl]);

    expect(stats.requestsFailed).toBe(0);

    // Wait for the stream to finish (pipeline is async)
    await new Promise<void>((resolve) => {
        if (bufferingStream.writableFinished) {
            resolve(undefined);
        } else {
            bufferingStream.once('finish', resolve);
            // Timeout fallback
            void setTimeout(1000).then(resolve);
        }
    });

    // the stream should be finished once the crawler finishes.
    expect(bufferingStream.writableFinished).toBe(true);

    const bufferedData = new Uint8Array(5 * 1024);
    let offset = 0;
    for await (const chunk of bufferingStream) {
        bufferedData.set(chunk, offset);
        offset += chunk.length;
    }

    expect(bufferedData.length).toBe(5 * 1024);
    expect(bufferedData).toEqual(await ReadableStreamGenerator.getUint8Array(5 * 1024, 789));
});

test('verifies TLS certificates by default', async () => {
    const crawler = new FileDownload({
        maxRequestRetries: 0,
        requestHandler: async () => {},
    });

    const stats = await crawler.run([new URL('/file', httpsUrl).toString()]);

    expect(stats.requestsFailed).toBe(1);
});

test('ignoreTlsErrors: true accepts invalid certificates', async () => {
    let status: number | undefined;

    const crawler = new FileDownload({
        maxRequestRetries: 0,
        ignoreTlsErrors: true,
        requestHandler: async ({ response }) => {
            status = response.status;
        },
    });

    const stats = await crawler.run([new URL('/file', httpsUrl).toString()]);

    expect(stats.requestsFailed).toBe(0);
    expect(status).toBe(200);
});

test('passes an abort signal to the HTTP client', async () => {
    // Without a signal, `ImpitHttpClient` keeps impit's own 30 s timeout, which cuts longer downloads short.
    const httpClient = new FetchHttpClient();
    const sendRequest = vi.spyOn(httpClient, 'sendRequest');

    const crawler = new FileDownload({
        maxRequestRetries: 0,
        httpClient,
        requestHandler: async ({ response }) => {
            await response.arrayBuffer();
        },
    });

    const stats = await crawler.run([new URL('/file?size=1024&seed=111', url).toString()]);

    expect(stats.requestsFailed).toBe(0);
    expect(sendRequest.mock.calls[0][1]?.signal).toBeInstanceOf(AbortSignal);
});

test('a failed request stops its download', async () => {
    const crawler = new FileDownload({
        maxRequestRetries: 0,
        httpClient: new FetchHttpClient(),
        requestHandler: async ({ response }) => {
            await response.body!.getReader().read();
            throw new Error('gave up after the first chunk');
        },
    });

    // A second per kilobyte, so the whole file would take 30 s.
    const fileUrl = new URL(`/file?size=${30 * 1024}&seed=222&throttle=1000`, url).toString();
    const start = Date.now();
    const stats = await crawler.run([fileUrl]);

    expect(stats.requestsFailed).toBe(1);
    expect(Date.now() - start).toBeLessThan(10_000);
});

test.each(httpClients)(
    'a failed request does not wait for its unread body (%s)',
    async (_name, httpClient) => {
        const crawler = new FileDownload({
            maxRequestRetries: 0,
            httpClient: httpClient(),
            requestHandler: async () => {
                throw new Error('gave up before reading');
            },
        });

        const stats = await crawler.run([new URL(`/file?size=${512 * 1024}&seed=333`, url).toString()]);

        expect(stats.requestsFailed).toBe(1);
    },
    10_000,
);

test.each(httpClients)(
    'a failed request does not wait for the rest of its body (%s)',
    async (_name, httpClient) => {
        const crawler = new FileDownload({
            maxRequestRetries: 0,
            httpClient: httpClient(),
            requestHandler: async ({ response }) => {
                await response.body!.getReader().read();
                throw new Error('gave up after the first chunk');
            },
        });

        const stats = await crawler.run([new URL(`/file?size=${512 * 1024}&seed=444`, url).toString()]);

        expect(stats.requestsFailed).toBe(1);
    },
    10_000,
);

test('a failed request with a locked but unread body does not crash the crawler', async () => {
    const crawler = new FileDownload({
        maxRequestRetries: 0,
        requestHandler: async ({ response }) => {
            response.body!.getReader();
            throw new Error('gave up before reading');
        },
    });

    const stats = await crawler.run([new URL('/file?size=1024&seed=555', url).toString()]);

    expect(stats.requestsFailed).toBe(1);
});
