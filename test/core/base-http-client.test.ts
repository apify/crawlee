import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { Readable } from 'node:stream';

import type { CustomFetchOptions } from '@crawlee/http-client';
import { BaseHttpClient, FetchHttpClient } from '@crawlee/http-client';
import { CookieJar } from 'tough-cookie';
import { afterAll, beforeAll, describe, expect, test, vitest } from 'vitest';

let server: http.Server;
let url: string;

beforeAll(async () => {
    server = http.createServer((req, res) => {
        if (new URL(req.url!, 'http://localhost').pathname === '/echo-cookies') {
            res.setHeader('content-type', 'application/json');
            res.end(JSON.stringify({ cookie: req.headers.cookie ?? '' }));
        } else {
            res.setHeader('content-type', 'text/plain');
            res.end('ok');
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

const httpClient = new FetchHttpClient();

describe('BaseHttpClient signal and timeoutMillis options', () => {
    test('sends a request without any signal or timeout', async () => {
        const response = await httpClient.sendRequest(new Request(url));
        expect(response.status).toBe(200);
    });

    test('aborts when a pre-aborted signal is passed', async () => {
        const controller = new AbortController();
        controller.abort();

        await expect(httpClient.sendRequest(new Request(url), { signal: controller.signal })).rejects.toThrow();
    });

    test('aborts when the signal is aborted after the request starts', async () => {
        const controller = new AbortController();
        setTimeout(() => controller.abort(), 50);

        const slowServer = http.createServer((_req, res) => {
            setTimeout(() => res.end('late'), 500);
        });

        await new Promise<void>((r) => slowServer.listen(r));
        const slowUrl = `http://127.0.0.1:${(slowServer.address() as AddressInfo).port}`;

        try {
            await expect(httpClient.sendRequest(new Request(slowUrl), { signal: controller.signal })).rejects.toThrow();
        } finally {
            await new Promise((r) => slowServer.close(r));
        }
    });

    test('aborts when timeoutMillis elapses', async () => {
        const slowServer = http.createServer((_req, res) => {
            setTimeout(() => res.end('late'), 500);
        });

        await new Promise<void>((r) => slowServer.listen(r));
        const slowUrl = `http://127.0.0.1:${(slowServer.address() as AddressInfo).port}`;

        try {
            await expect(httpClient.sendRequest(new Request(slowUrl), { timeoutMillis: 50 })).rejects.toThrow();
        } finally {
            await new Promise((r) => slowServer.close(r));
        }
    });

    test('aborts when both signal and timeoutMillis are provided and the signal fires first', async () => {
        const slowServer = http.createServer((_req, res) => {
            setTimeout(() => res.end('late'), 500);
        });

        await new Promise<void>((r) => slowServer.listen(r));
        const slowUrl = `http://127.0.0.1:${(slowServer.address() as AddressInfo).port}`;

        const controller = new AbortController();
        setTimeout(() => controller.abort(), 50);

        try {
            await expect(
                httpClient.sendRequest(new Request(slowUrl), { signal: controller.signal, timeoutMillis: 5_000 }),
            ).rejects.toThrow();
        } finally {
            await new Promise((r) => slowServer.close(r));
        }
    });
});

describe('BaseHttpClient cookie handling', () => {
    test('merges jar cookies with existing Cookie header', async () => {
        const jar = new CookieJar();
        await jar.setCookie('jar_cookie=from_jar', `${url}/echo-cookies`);
        await jar.setCookie('shared=from_jar', `${url}/echo-cookies`);

        const request = new Request(`${url}/echo-cookies`, {
            headers: { Cookie: 'shared=from_header; header_only=explicit' },
        });

        const response = await httpClient.sendRequest(request, { cookieJar: jar });
        const body = (await response.json()) as { cookie: string };

        expect(body.cookie).toContain('header_only=explicit');
        expect(body.cookie).toContain('jar_cookie=from_jar');
        // header takes precedence over jar for same-named cookie
        expect(body.cookie).toContain('shared=from_header');
        expect(body.cookie).not.toContain('shared=from_jar');
    });

    test('uses only jar cookies when no Cookie header is set', async () => {
        const jar = new CookieJar();
        await jar.setCookie('only_jar=value', `${url}/echo-cookies`);

        const response = await httpClient.sendRequest(new Request(`${url}/echo-cookies`), { cookieJar: jar });
        const body = (await response.json()) as { cookie: string };

        expect(body.cookie).toBe('only_jar=value');
    });

    test('preserves Cookie header when jar is empty', async () => {
        const jar = new CookieJar();
        const request = new Request(`${url}/echo-cookies`, {
            headers: { Cookie: 'header_only=value' },
        });

        const response = await httpClient.sendRequest(request, { cookieJar: jar });
        const body = (await response.json()) as { cookie: string };

        expect(body.cookie).toBe('header_only=value');
    });
});

describe('BaseHttpClient credentials on redirects', () => {
    const credentials = {
        'authorization': 'Bearer secret',
        'proxy-authorization': 'Basic secret',
        'cookie': 'token=secret',
    };

    const echoCredentials = (req: http.IncomingMessage, res: http.ServerResponse) => {
        res.setHeader('content-type', 'application/json');
        res.end(
            JSON.stringify({
                'authorization': req.headers.authorization ?? null,
                'proxy-authorization': req.headers['proxy-authorization'] ?? null,
                'cookie': req.headers.cookie ?? null,
            }),
        );
    };

    let target: http.Server;
    let redirector: http.Server;
    let redirectorUrl: string;

    beforeAll(async () => {
        target = http.createServer(echoCredentials);
        await new Promise<void>((resolve) => target.listen(resolve));
        // A different host, so that the cookie jar does not match it either
        const targetUrl = `http://localhost:${(target.address() as AddressInfo).port}`;

        redirector = http.createServer((req, res) => {
            const { pathname } = new URL(req.url!, 'http://localhost');

            if (pathname === '/cross-origin') {
                res.writeHead(302, { location: `${targetUrl}/echo` }).end();
            } else if (pathname === '/same-origin') {
                res.writeHead(302, { location: '/echo' }).end();
            } else if (pathname === '/with-body') {
                res.writeHead(302, { 'location': '/echo', 'content-type': 'text/html' }).end(
                    '<html><body>Moved <a href="/echo">here</a></body></html>',
                );
            } else if (pathname === '/set-cookie') {
                res.writeHead(302, { 'location': '/echo', 'set-cookie': 'session=new' }).end();
            } else {
                echoCredentials(req, res);
            }
        });
        await new Promise<void>((resolve) => redirector.listen(resolve));
        redirectorUrl = `http://127.0.0.1:${(redirector.address() as AddressInfo).port}`;
    });

    afterAll(async () => {
        await new Promise((resolve) => redirector.close(resolve));
        await new Promise((resolve) => target.close(resolve));
    });

    test('follows redirects by default', async () => {
        const response = await httpClient.sendRequest(new Request(`${redirectorUrl}/same-origin`));

        expect(response.status).toBe(200);
        expect(response.url).toBe(`${redirectorUrl}/echo`);
    });

    test("returns the redirect response for a request with `redirect: 'manual'`", async () => {
        const response = await httpClient.sendRequest(
            new Request(`${redirectorUrl}/same-origin`, { redirect: 'manual' }),
        );

        expect(response.status).toBe(302);
        expect(response.headers.get('location')).toBe('/echo');
    });

    describe('redirect response bodies', () => {
        class CapturingHttpClient extends FetchHttpClient {
            responses: Response[] = [];

            protected override async fetch(
                request: Request,
                options?: RequestInit & CustomFetchOptions,
            ): Promise<Response> {
                const response = await super.fetch(request, options);
                this.responses.push(response);
                return response;
            }
        }

        test('releases the body of a redirect response it follows', async () => {
            const client = new CapturingHttpClient();

            const response = await client.sendRequest(new Request(`${redirectorUrl}/with-body`));

            expect(response.status).toBe(200);
            expect(client.responses.map((r) => r.status)).toEqual([302, 200]);
            expect(client.responses[0].bodyUsed).toBe(true);
            expect(client.responses[1].bodyUsed).toBe(false);
        });

        test("leaves the body of a redirect response returned with `redirect: 'manual'` readable", async () => {
            const client = new CapturingHttpClient();

            const response = await client.sendRequest(
                new Request(`${redirectorUrl}/with-body`, { redirect: 'manual' }),
            );

            expect(response.status).toBe(302);
            expect(response.bodyUsed).toBe(false);
            expect(await response.text()).toContain('Moved');
        });
    });

    test("rejects on a redirect for a request with `redirect: 'error'`", async () => {
        await expect(
            httpClient.sendRequest(new Request(`${redirectorUrl}/same-origin`, { redirect: 'error' })),
        ).rejects.toThrow(/redirect/i);
    });

    test('does not forward credential headers to a different origin', async () => {
        const response = await httpClient.sendRequest(
            new Request(`${redirectorUrl}/cross-origin`, { headers: credentials }),
        );

        expect(await response.json()).toEqual({ 'authorization': null, 'proxy-authorization': null, 'cookie': null });
    });

    test('does not send cookies of the previous origin to a different origin', async () => {
        const cookieJar = new CookieJar();
        await cookieJar.setCookie('session=secret', redirectorUrl);

        const response = await httpClient.sendRequest(new Request(`${redirectorUrl}/cross-origin`), { cookieJar });

        expect(await response.json()).toMatchObject({ cookie: null });
    });

    test('keeps credential headers on a same-origin redirect', async () => {
        const response = await httpClient.sendRequest(
            new Request(`${redirectorUrl}/same-origin`, { headers: credentials }),
        );

        expect(await response.json()).toEqual(credentials);
    });

    test('sends cookies updated by a same-origin redirect', async () => {
        const cookieJar = new CookieJar();
        await cookieJar.setCookie('session=old', redirectorUrl);

        const response = await httpClient.sendRequest(new Request(`${redirectorUrl}/set-cookie`), { cookieJar });

        expect(await response.json()).toMatchObject({ cookie: 'session=new' });
    });

    test('does not send cookies scoped to the path of the previous request on a same-origin redirect', async () => {
        const cookieJar = new CookieJar();
        await cookieJar.setCookie('session=secret; Path=/same-origin', redirectorUrl);

        const response = await httpClient.sendRequest(new Request(`${redirectorUrl}/same-origin`), { cookieJar });

        expect(await response.json()).toMatchObject({ cookie: null });
    });
});

describe('BaseHttpClient TLS error handling', () => {
    class CapturingHttpClient extends BaseHttpClient {
        lastFetchOptions?: RequestInit & CustomFetchOptions;

        override async fetch(request: Request, options?: RequestInit & CustomFetchOptions): Promise<Response> {
            this.lastFetchOptions = options;
            return fetch(request, options);
        }
    }

    test('passes ignoreTlsErrors from session.proxyInfo to fetch', async () => {
        const client = new CapturingHttpClient();
        const session = { proxyInfo: { ignoreTlsErrors: true } } as any;

        await client.sendRequest(new Request(url), { session });

        expect(client.lastFetchOptions?.ignoreTlsErrors).toBe(true);
    });

    test('passes an explicit ignoreTlsErrors option to fetch', async () => {
        const client = new CapturingHttpClient();

        await client.sendRequest(new Request(url), { ignoreTlsErrors: true });

        expect(client.lastFetchOptions?.ignoreTlsErrors).toBe(true);
    });

    test('session proxyInfo.ignoreTlsErrors wins over an explicit false option', async () => {
        const client = new CapturingHttpClient();
        const session = { proxyInfo: { ignoreTlsErrors: true } } as any;

        await client.sendRequest(new Request(url), { session, ignoreTlsErrors: false });

        expect(client.lastFetchOptions?.ignoreTlsErrors).toBe(true);
    });

    test('leaves ignoreTlsErrors unset without a session proxy', async () => {
        const client = new CapturingHttpClient();

        await client.sendRequest(new Request(url));

        expect(client.lastFetchOptions?.ignoreTlsErrors).toBeUndefined();
    });

    test('FetchHttpClient warns when ignoreTlsErrors is requested', async () => {
        const warningOnce = vitest.fn();
        const client = new FetchHttpClient({ logger: { warningOnce } as any });

        await client.sendRequest(new Request(url), { ignoreTlsErrors: true });
        expect(warningOnce).toHaveBeenCalledWith(expect.stringContaining('ignoreTlsErrors'));

        warningOnce.mockClear();
        await client.sendRequest(new Request(url));
        expect(warningOnce).not.toHaveBeenCalled();
    });

    test('FetchHttpClient refuses to send proxied requests', async () => {
        const client = new FetchHttpClient();
        const session = { proxyInfo: { url: 'http://proxy.example.com:8000' } } as any;

        await expect(
            client.sendRequest(new Request(url), { proxyUrl: 'http://proxy.example.com:8000' }),
        ).rejects.toThrow(/does not support proxies/);
        await expect(client.sendRequest(new Request(url), { session })).rejects.toThrow(/does not support proxies/);
    });
});

describe('BaseHttpClient redirects that keep the request body', () => {
    let redirectServer: http.Server;
    let redirectUrl: string;

    beforeAll(async () => {
        redirectServer = http.createServer(async (req, res) => {
            const { pathname, searchParams } = new URL(req.url!, 'http://localhost');

            if (pathname === '/redirect') {
                req.resume();
                // `then` chains one more redirect with that status
                const then = searchParams.get('then');
                res.writeHead(Number(searchParams.get('status')), {
                    location: then ? `/redirect?status=${then}` : '/echo',
                });
                res.end();
                return;
            }

            let body = '';
            for await (const chunk of req) body += chunk;

            res.setHeader('content-type', 'application/json');
            res.setHeader('x-method', req.method!);
            res.setHeader('x-received-content-type', req.headers['content-type'] ?? '');
            res.end(JSON.stringify({ method: req.method, body }));
        });

        await new Promise<void>((resolve) => redirectServer.listen(resolve));
        redirectUrl = `http://127.0.0.1:${(redirectServer.address() as AddressInfo).port}`;
    });

    afterAll(async () => {
        await new Promise((resolve) => redirectServer.close(resolve));
    });

    test.each([
        [307, 'POST'],
        [308, 'POST'],
        [301, 'PUT'],
        [302, 'PATCH'],
    ])('resends the body after a %i redirect of a %s request', async (status, method) => {
        const init: RequestInit = { method, body: 'hello' };
        const response = await httpClient.sendRequest(new Request(`${redirectUrl}/redirect?status=${status}`, init));

        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({ method, body: 'hello' });
    });

    test('keeps the HEAD method after a 303 redirect', async () => {
        const response = await httpClient.sendRequest(
            new Request(`${redirectUrl}/redirect?status=303`, { method: 'HEAD' }),
        );

        expect(response.status).toBe(200);
        expect(response.headers.get('x-method')).toBe('HEAD');
    });

    test('resends a streamed body after a 307 redirect', async () => {
        const response = await httpClient.sendRequest(
            new Request(`${redirectUrl}/redirect?status=307`, {
                method: 'POST',
                body: Readable.toWeb(Readable.from(['hel', 'lo'])) as ReadableStream,
                duplex: 'half',
            } as RequestInit),
        );

        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({ method: 'POST', body: 'hello' });
    });

    test('resends the body through consecutive 307 and 308 redirects', async () => {
        const response = await httpClient.sendRequest(
            new Request(`${redirectUrl}/redirect?status=307&then=308`, { method: 'POST', body: 'hello' }),
        );

        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({ method: 'POST', body: 'hello' });
    });

    test('drops Content-Type after a redirect switches POST to GET', async () => {
        const response = await httpClient.sendRequest(
            new Request(`${redirectUrl}/redirect?status=302`, {
                method: 'POST',
                headers: { 'content-type': 'application/x-crawlee-test' },
                body: 'hello',
            }),
        );

        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({ method: 'GET', body: '' });
        expect(response.headers.get('x-received-content-type')).toBe('');
    });

    test('preserves Content-Type after a method-preserving redirect', async () => {
        const response = await httpClient.sendRequest(
            new Request(`${redirectUrl}/redirect?status=307`, {
                method: 'POST',
                headers: { 'content-type': 'application/x-crawlee-test' },
                body: 'hello',
            }),
        );

        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({ method: 'POST', body: 'hello' });
        expect(response.headers.get('x-received-content-type')).toBe('application/x-crawlee-test');
    });

    test('keeps Content-Type dropped through a subsequent bodyless redirect', async () => {
        const response = await httpClient.sendRequest(
            new Request(`${redirectUrl}/redirect?status=302&then=307`, {
                method: 'POST',
                headers: { 'content-type': 'application/x-crawlee-test' },
                body: 'hello',
            }),
        );

        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({ method: 'GET', body: '' });
        expect(response.headers.get('x-received-content-type')).toBe('');
    });

    test.each([
        [302, 301],
        [303, 307],
    ])(
        'sends no body once a %i redirect switched a POST to GET, through a following %i redirect',
        async (first, second) => {
            const response = await httpClient.sendRequest(
                new Request(`${redirectUrl}/redirect?status=${first}&then=${second}`, {
                    method: 'POST',
                    body: 'hello',
                }),
            );

            expect(response.status).toBe(200);
            expect(await response.json()).toEqual({ method: 'GET', body: '' });
        },
    );
});

describe('BaseHttpClient URL scheme restriction', () => {
    test.each(['file:///etc/passwd', 'data:text/plain,hello', 'ftp://example.com/file.txt'])(
        'rejects a request to %s without fetching it',
        async (target) => {
            const fetchSpy = vitest.spyOn(httpClient as any, 'fetch');

            try {
                await expect(httpClient.sendRequest(new Request(target))).rejects.toThrow(/unsupported URL scheme/);
                expect(fetchSpy).not.toBeCalled();
            } finally {
                fetchSpy.mockRestore();
            }
        },
    );

    test('rejects a redirect to a non-http(s) URL', async () => {
        const redirectServer = http.createServer((_req, res) => {
            res.statusCode = 302;
            res.setHeader('location', 'file:///etc/passwd');
            res.end();
        });

        await new Promise<void>((r) => redirectServer.listen(r));
        const redirectUrl = `http://127.0.0.1:${(redirectServer.address() as AddressInfo).port}`;

        try {
            await expect(httpClient.sendRequest(new Request(redirectUrl))).rejects.toThrow(/unsupported URL scheme/);
        } finally {
            await new Promise((r) => redirectServer.close(r));
        }
    });
});
