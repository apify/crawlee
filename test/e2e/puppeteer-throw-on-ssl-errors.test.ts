import type { RequestListener, Server as HttpServer } from 'node:http';
import type { Server as HttpsServer } from 'node:https';
import type { AddressInfo } from 'node:net';

import { testActor } from '@apify/test-tools';

import { eachRuntime, getStats, scenario } from './harness.js';

export const main = async () => {
    const { EventEmitter } = await import('node:events');
    const { createServer: createHttpServer } = await import('node:http');
    const { createServer: createHttpsServer } = await import('node:https');
    const { Actor } = await import('apify');
    const { Dataset, PuppeteerCrawler } = await import('@crawlee/puppeteer');
    const { generate } = await import('selfsigned');

    // Generated on the fly and served locally so the test doesn't depend on badssl.com.
    const localhost = [{ name: 'commonName', value: 'localhost' }];
    const day = 24 * 60 * 60 * 1000;
    const badCerts = {
        'self-signed': await generate(localhost, { keyType: 'ec' }),
        'expired': await generate(localhost, {
            keyType: 'ec',
            notBeforeDate: new Date(Date.now() - 2 * day),
            notAfterDate: new Date(Date.now() - day),
        }),
        'wrong-host': await generate([{ name: 'commonName', value: 'wrong.host.test' }], { keyType: 'ec' }),
    };

    const page =
        (title: string): RequestListener =>
        (_req, res) => {
            res.setHeader('content-type', 'text/html');
            res.end(`<html><head><title>${title}</title></head><body></body></html>`);
        };

    const servers: (HttpServer | HttpsServer)[] = [];
    const listen = async (server: HttpServer | HttpsServer) => {
        server.listen(0, '127.0.0.1');
        await EventEmitter.once(server, 'listening');
        servers.push(server);
        return (server.address() as AddressInfo).port;
    };

    const badSslUrls: string[] = [];
    for (const [name, pems] of Object.entries(badCerts)) {
        const server = createHttpsServer({ key: pems.private, cert: pems.cert }, page(name));
        badSslUrls.push(`https://127.0.0.1:${await listen(server)}/`);
    }
    const validUrl = `http://127.0.0.1:${await listen(createHttpServer(page('valid')))}/`;

    await Actor.main(async () => {
        const crawler = new PuppeteerCrawler({
            launchContext: { launchOptions: { acceptInsecureCerts: false } }, // This is the default
            preNavigationHooks: [
                ({ gotoOptions }) => {
                    gotoOptions.waitUntil = ['networkidle2'];
                },
            ],
            async requestHandler({ page: browserPage, request, log }) {
                log.info(`Scraping ${request.url}`);
                const title = await browserPage.title();
                await Dataset.pushData({ url: request.url, title });
            },
        });

        await crawler.run([...badSslUrls, validUrl]);

        for (const server of servers) {
            server.close();
            server.closeAllConnections();
        }
    });
};

const actor = scenario('puppeteer-throw-on-ssl-errors', import.meta.filename, main, {
    image: 'puppeteer',
    memory: 16384,
});

eachRuntime((runtime) => {
    testActor(actor, 'fails requests to sites with bad certificates', async ({ expect, run }) => {
        const result = await run({ runtime });
        const stats = await getStats(result);
        const { items } = await result.getDataset<{ title: string }>();

        expect(result.status).toBe('SUCCEEDED');
        expect(stats.requestsSucceeded).toBe(1);
        expect(stats.requestsFailed).toBe(3);
        expect(items.map((item) => item.title)).toEqual(['valid']);
    });
});
