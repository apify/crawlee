import type { BrowserLaunchContext, CrawlerRemoteBrowserOptions } from '@crawlee/browser';
import { BrowserLauncher, Configuration } from '@crawlee/browser';
import { parseArgument, schemas } from '@crawlee/utils/internal';
import type { BrowserType, LaunchOptions } from 'playwright';
import { z } from 'zod';

import type { StagehandOptions } from './stagehand-crawler.js';
import { StagehandPlugin } from './stagehand-plugin.js';

/**
 * Launch context for Stagehand crawler with AI-specific options.
 */
export interface StagehandLaunchContext extends BrowserLaunchContext<LaunchOptions, BrowserType> {
    /**
     * Playwright launch options.
     * These will be passed to Stagehand's localBrowserLaunchOptions after fingerprinting is applied.
     */
    launchOptions?: LaunchOptions & Parameters<BrowserType['launchPersistentContext']>[1];

    /**
     * URL to a HTTP proxy server. It must define the port number,
     * and it may also contain proxy username and password.
     *
     * Example: `http://bob:pass123@proxy.example.com:1234`.
     */
    proxyUrl?: string;

    /**
     * If `true` and `executablePath` is not set,
     * Playwright will launch full Google Chrome browser available on the machine
     * rather than the bundled Chromium.
     * @default false
     */
    useChrome?: boolean;
}

/**
 * StagehandLauncher is based on BrowserLauncher and creates StagehandPlugin instances.
 * It manages the lifecycle of Stagehand browsers with fingerprinting and anti-blocking features.
 *
 * @ignore
 */
export class StagehandLauncher extends BrowserLauncher<StagehandPlugin> {
    /**
     * @internal
     */
    protected static override optionsShape = {
        ...BrowserLauncher.optionsShape,
        // Passthrough schemas — the launcher module object must keep its prototype through parsing.
        launcher: schemas.anyObject.optional(),
        launchContextOptions: schemas.anyObject.optional(),
        stagehandOptions: schemas.anyObject.optional(),
    };

    /** @internal */
    protected static override optionsSchema = z.strictObject(StagehandLauncher.optionsShape);

    readonly #stagehandOptions: StagehandOptions;

    /**
     * All StagehandLauncher parameters are passed via the launchContext object.
     */
    constructor(
        // `stagehandOptions` is not part of the public `StagehandLaunchContext`: it is how
        // `stagehandBrowserPool()` threads the crawler's resolved Stagehand options through the launcher.
        launchContext: StagehandLaunchContext & { stagehandOptions?: StagehandOptions } = {},
        override readonly configuration = Configuration.getGlobalConfiguration(),
    ) {
        const parsedContext = parseArgument(launchContext, StagehandLauncher.optionsSchema, 'StagehandLaunchContext');

        const {
            launcher = BrowserLauncher.requireLauncherOrThrow<typeof import('playwright')>(
                'playwright',
                'apify/actor-node-playwright-*',
            ).chromium,
            stagehandOptions = {},
        } = parsedContext;

        const { launchOptions = {}, ...rest } = parsedContext;

        // Call super first before initializing properties
        super(
            {
                ...rest,
                launchOptions: {
                    ...launchOptions,
                    executablePath: getDefaultExecutablePath(parsedContext, configuration),
                },
                launcher,
            },
            configuration,
        );

        this.#stagehandOptions = {
            env: 'LOCAL',
            model: 'openai/gpt-4.1-mini',
            ...stagehandOptions,
        };

        this.Plugin = StagehandPlugin;
    }

    /**
     * Creates a new StagehandPlugin instance with resolved options.
     */
    override createBrowserPlugin(remoteBrowser?: CrawlerRemoteBrowserOptions): StagehandPlugin {
        let cdpUrl: string | undefined;

        if (remoteBrowser) {
            if (typeof remoteBrowser.endpoint !== 'string' || !remoteBrowser.endpoint.trim()) {
                throw new Error(
                    'StagehandCrawler only supports a static string `remoteBrowser.endpoint`; ' +
                        'function and `RemoteBrowserProvider` endpoints are not supported.',
                );
            }

            if (this.#stagehandOptions.env === 'BROWSERBASE') {
                throw new Error(
                    'StagehandCrawler: `remoteBrowser` cannot be combined with `stagehandOptions.env: "BROWSERBASE"`.',
                );
            }

            if (this.proxyUrl || this.launchOptions.proxy) {
                throw new Error(
                    'StagehandCrawler: `remoteBrowser` cannot be combined with a proxy because Stagehand ignores launch options when attaching to an existing browser.',
                );
            }

            cdpUrl = remoteBrowser.endpoint;
        }

        return new StagehandPlugin(this.launcher as BrowserType, {
            ...this.otherLaunchContextProps,
            proxyUrl: this.proxyUrl,
            launchOptions: this.createLaunchOptions(),
            stagehandOptions: this.#stagehandOptions, // Set AFTER to override any unresolved options
            ...(cdpUrl ? { cdpUrl } : {}),
        });
    }
}

/**
 * Gets the default executable path for the browser.
 * @ignore
 */
function getDefaultExecutablePath(
    launchContext: StagehandLaunchContext,
    configuration: Configuration,
): string | undefined {
    const pathFromPlaywrightImage = configuration.defaultBrowserPath;
    const { launchOptions = {} } = launchContext;

    if (launchOptions.executablePath) {
        return launchOptions.executablePath;
    }

    if (launchContext.useChrome) {
        return undefined;
    }

    if (pathFromPlaywrightImage) {
        return pathFromPlaywrightImage;
    }

    return undefined;
}
