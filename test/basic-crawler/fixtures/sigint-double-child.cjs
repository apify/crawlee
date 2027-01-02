// Runs a slow crawler and prints markers the parent test watches. The parent
// (POSIX only) registers the crawler's SIGINT handler first, then delivers two
// SIGINTs ~5ms apart — how `npm start` forwards the terminal signal.
const { BasicCrawler } = require('@crawlee/basic');

process.stdout.write('CHILD-READY\n');

(async () => {
    const crawler = new BasicCrawler({
        maxRequestRetries: 0,
        maxConcurrency: 1,
        requestHandler: async () => {
            await new Promise((r) => setTimeout(r, 10_000));
        },
    });
    const requests = Array.from({ length: 5 }, (_, i) => ({ url: `https://example.com/${i}` }));
    await crawler.addRequests(requests);

    setTimeout(() => process.stderr.write('SIGINT-HANDLER-REGISTERED\n'), 200);

    await crawler.run();
    process.stdout.write('CHILD-RUN-ENDED\n');
    process.exit(0);
})();
