import { testActor } from '@apify/test-tools';

import { eachRuntime, getStats, scenario, validateDataset } from './harness.js';

export const main = async () => {
    const { Actor } = await import('apify');
    const { CheerioCrawler, Dataset } = await import('@crawlee/cheerio');

    await Actor.main(async () => {
        const crawler = new CheerioCrawler({
            statusMessageCallback: async (ctx) => {
                return ctx.crawler.setStatusMessage(`this is status message from ${new Date().toISOString()}`, {
                    level: 'INFO',
                });
            },
            statusMessageLoggingInterval: 1,
            async requestHandler({ $, enqueueLinks, request, log }) {
                const { url } = request;
                await enqueueLinks({
                    include: ['https://crawlee.dev/js/docs/**'],
                });

                const pageTitle = $('title').first().text();
                log.info(`URL: ${url} TITLE: ${pageTitle}`);

                await Dataset.pushData({ url, pageTitle });
            },
        });

        await crawler.run(['https://crawlee.dev/js/docs/quick-start']);
    });
};

const actor = scenario('cheerio-default', import.meta.filename, main, { memory: 4096 });

eachRuntime((runtime) => {
    testActor(actor, 'crawls the docs and stores page titles', async ({ expect, run }) => {
        const result = await run({ runtime });
        const stats = await getStats(result);
        const { items } = await result.getDataset<any>();

        expect(result.status).toBe('SUCCEEDED');
        expect(stats.requestsSucceeded).toBeGreaterThan(40);
        expect(items.length).toBeGreaterThan(40);
        expect(validateDataset(items, ['url', 'pageTitle'])).toBe(true);
    });
});
