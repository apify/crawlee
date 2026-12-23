import type { BrowserLaunchContext, CrawlerRemoteBrowserOptions } from '@crawlee/browser';
import { BrowserLauncher, Configuration, serviceLocator } from '@crawlee/browser';
import { parseArgument, schemas } from '@crawlee/utils/internal';
import type { BrowserType, LaunchOptions } from 'playwright';
import { z } from 'zod';

import { BrowserbaseProvider } from './browserbase-provider.js';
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
            model: 'openai/gpt-4.1-mini',
            ...stagehandOptions,
        };

        this.Plugin = StagehandPlugin;
    }

    /**
     * Creates a new StagehandPlugin instance with resolved options. With `remoteBrowser`, Stagehand attaches to the
     * remote browser instead of launching one.
     */
    override createBrowserPlugin(remoteBrowser?: CrawlerRemoteBrowserOptions): StagehandPlugin {
        // oxlint-disable-next-line typescript/no-deprecated -- this is where the deprecated options are translated
        const { env, projectId, ...stagehandOptions } = this.#stagehandOptions;

        if (env !== undefined) {
            serviceLocator
                .getLogger()
                .deprecated('`stagehandOptions.env` is deprecated, pass a `BrowserbaseProvider` as `remoteBrowser`.');
        }

        if (env === 'BROWSERBASE') {
            if (remoteBrowser) {
                throw new Error(
                    'StagehandCrawler cannot combine `remoteBrowser` with `stagehandOptions.env: "BROWSERBASE"`.',
                );
            }
            // `apiKey` was the Browserbase key; the LLM key falls back to the provider's environment variable.
            const { apiKey, ...rest } = stagehandOptions;
            return this.#createPlugin(rest, { endpoint: new BrowserbaseProvider({ apiKey, projectId }) });
        }

        return this.#createPlugin(stagehandOptions, remoteBrowser);
    }

    #createPlugin(stagehandOptions: StagehandOptions, remoteBrowser?: CrawlerRemoteBrowserOptions): StagehandPlugin {
        return new StagehandPlugin(this.launcher as BrowserType, {
            ...this.otherLaunchContextProps,
            proxyUrl: this.proxyUrl,
            launchOptions: this.createLaunchOptions(),
            stagehandOptions, // Set AFTER to override any unresolved options
            remoteBrowser,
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
