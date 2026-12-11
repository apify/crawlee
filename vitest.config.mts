import { existsSync } from 'node:fs';
import { availableParallelism, totalmem } from 'node:os';
import { resolve } from 'node:path';

import { defaultExclude, defineConfig, mergeConfig } from 'vitest/config';

// Tests that drive real browsers: ~70% of the suite's CPU time and all of its memory pressure.
// They get their own project so `maxWorkers` can be capped independently, and `sequence.groupOrder`
// keeps them from running next to the cheap tests.
const browserTests = [
    'test/browser-pool/**/*.test.ts',
    'test/core/autoscaling/memory-info-v2.test.ts',
    'test/core/browser-launchers/*.test.ts',
    'test/core/crawlers/adaptive-playwright-crawler.test.ts',
    'test/core/crawlers/browser-crawler.test.ts',
    'test/core/crawlers/playwright-crawler.test.ts',
    'test/core/crawlers/puppeteer-crawler.test.ts',
    'test/core/enqueue-links/click-elements.test.ts',
    'test/core/enqueue-links/enqueue-links.test.ts',
    'test/core/playwright-utils.test.ts',
    'test/core/puppeteer-request-interception.test.ts',
    'test/core/puppeteer-utils.test.ts',
];

// vitest's default of one worker per core (minus one) is fine for cheap tests but not for tests
// holding browsers, which cost a process tree and ~1.2 GB each. Both projects scale with the
// machine, then stop where measurement stopped paying: wall time floors out on the longest single
// file, so wider runs only buy contention and flakes. Override with CRAWLEE_TEST_WORKERS /
// CRAWLEE_TEST_BROWSER_WORKERS.
const cores = availableParallelism();
const memoryGiB = totalmem() / 1024 ** 3;
const workers = (override: string | undefined, ...limits: number[]) =>
    Number(override) || Math.max(1, Math.floor(Math.min(...limits, cores - 1)));

const baseConfig = defineConfig({
    test: {
        globals: true,
        // The e2e tests annotate every Actor run with its link. As GitHub notices those flood the log, and only
        // 10 of them are kept. A failed test still prints its run link with the failure.
        ...(process.env.GITHUB_ACTIONS && {
            reporters: ['default', ['github-actions', { displayAnnotations: false }]],
        }),
        setupFiles: ['./test/vitest.setup.ts'],
        coverage: {
            provider: 'v8',
            reporter: ['text', 'lcov', 'cobertura'],
            exclude: ['**/node_modules/**', '**/dist/**', '**/test/**'],
        },
        restoreMocks: true,
        testTimeout: 60_000,
        hookTimeout: 60_000,
        alias: [
            { find: 'crawlee', replacement: resolve(import.meta.dirname, './packages/crawlee/src') },
            { find: '@crawlee/basic', replacement: resolve(import.meta.dirname, './packages/basic-crawler/src') },
            { find: '@crawlee/browser', replacement: resolve(import.meta.dirname, './packages/browser-crawler/src') },
            { find: '@crawlee/http', replacement: resolve(import.meta.dirname, './packages/http-crawler/src') },
            { find: '@crawlee/cheerio', replacement: resolve(import.meta.dirname, './packages/cheerio-crawler/src') },
            {
                find: '@crawlee/playwright',
                replacement: resolve(import.meta.dirname, './packages/playwright-crawler/src'),
            },
            {
                find: '@crawlee/puppeteer',
                replacement: resolve(import.meta.dirname, './packages/puppeteer-crawler/src'),
            },
            {
                find: '@crawlee/stagehand',
                replacement: resolve(import.meta.dirname, './packages/stagehand-crawler/src'),
            },
            {
                find: '@crawlee/core/internal',
                replacement: resolve(import.meta.dirname, './packages/core/src/internal'),
            },
            {
                find: '@crawlee/utils/internal',
                replacement: resolve(import.meta.dirname, './packages/utils/src/internal'),
            },
            // The generic `@crawlee/*` aliases below map specifiers to workspace package sources. They
            // exclude `@crawlee/fs-storage-native` via a negative lookahead, since it is a real external
            // (npm) dependency with no `packages/fs-storage-native` source — letting it resolve normally
            // through node_modules.
            {
                find: /^@crawlee\/(?!fs-storage-native)(.*)\/(.*)$/,
                replacement: resolve(import.meta.dirname, './packages/$1/$2'),
            },
            {
                find: /^@crawlee\/(?!fs-storage-native)(.*)$/,
                replacement: resolve(import.meta.dirname, './packages/$1/src'),
            },
            { find: /^test\/(.*)$/, replacement: resolve(import.meta.dirname, './test/$1') },
        ],
        retry: process.env.RETRY_TESTS ? 3 : 0,
        projects: [
            {
                extends: true,
                test: {
                    name: 'unit',
                    exclude: [...defaultExclude, ...browserTests, 'test/e2e/**'],
                    maxWorkers: workers(process.env.CRAWLEE_TEST_WORKERS, 8),
                },
            },
            {
                extends: true,
                test: {
                    name: 'browser',
                    include: browserTests,
                    maxWorkers: workers(process.env.CRAWLEE_TEST_BROWSER_WORKERS, 4, cores / 2, memoryGiB / 3),
                    // `test.concurrent` in the browser-pool tests multiplies the worker cap by
                    // vitest's default of 5 concurrent tests per file, each with its own browser.
                    maxConcurrency: 2,
                    sequence: { groupOrder: 1 },
                },
            },
            {
                extends: true,
                test: {
                    name: 'e2e',
                    include: ['test/e2e/**/*.test.ts'],
                    globalSetup: ['./test/e2e/global-setup.ts'],
                    // Runs take 4-16 GB each; keep the sum under the account's memory limit.
                    maxWorkers: 8,
                    // `@apify/test-tools` prunes old builds in an `afterAll` without a timeout of its own.
                    hookTimeout: 30 * 60_000,
                },
            },
        ],
    },
});

// Optional local override, gitignored. Resolved once per project, so it must stay side-effect free.
const localConfigPath = resolve(import.meta.dirname, './vitest.config.local.mts');
let finalConfig = baseConfig;

if (existsSync(localConfigPath)) {
    const localConfigModule = await import(localConfigPath);
    finalConfig = mergeConfig(baseConfig, localConfigModule.default);
}

export default finalConfig;
