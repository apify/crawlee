import type { Configuration, CrawlerRemoteBrowserOptions } from '@crawlee/browser';
import type { BrowserPool, BrowserPoolHooks, BrowserPoolOptions } from '@crawlee/browser-pool';
import type { Page } from 'playwright';

import type { StagehandOptions } from './stagehand-crawler.js';
import type { StagehandLaunchContext } from './stagehand-launcher.js';
import { StagehandLauncher } from './stagehand-launcher.js';
import type { StagehandPlugin } from './stagehand-plugin.js';

/** A {@apilink BrowserPool} of Stagehand browsers, as built by {@apilink stagehandBrowserPool}. */
export type StagehandBrowserPool = BrowserPool<{ browserPlugins: [StagehandPlugin] }, [StagehandPlugin]>;

export interface StagehandBrowserPoolOptions
    extends
        Omit<BrowserPoolOptions, 'browserPlugins'>,
        BrowserPoolHooks<
            ReturnType<StagehandPlugin['createController']>,
            ReturnType<StagehandPlugin['createLaunchContext']>,
            Page
        > {
    /** How to launch the browser: which Playwright browser type, proxy, user data dir, ... */
    launchContext?: StagehandLaunchContext;

    /** Stagehand configuration for the AI behavior. */
    stagehandOptions?: StagehandOptions;

    /**
     * Whether to run the browser in headless mode. Shorthand for `launchContext.launchOptions.headless`.
     * Defaults to `true`, and can also be set via {@apilink Configuration}.
     */
    headless?: boolean;

    /** Configuration to read the browser defaults from. Defaults to the global configuration. */
    configuration?: Configuration;

    /**
     * Attach Stagehand to a remote Chromium browser instead of launching one; see
     * {@apilink BrowserCrawlerOptions.remoteBrowser}. A static `endpoint` cannot be combined with a proxy, and the
     * browser behind it is left running when the pool closes.
     */
    remoteBrowser?: CrawlerRemoteBrowserOptions;
}

/**
 * Builds a {@apilink BrowserPool} of Stagehand browsers to pass to a {@apilink StagehandCrawler} as its
 * {@apilink BrowserCrawlerOptions.browserPool|`browserPool`}.
 *
 * It accepts every {@apilink BrowserPoolOptions|`BrowserPool` option} plus the crawler's own `launchContext`,
 * `stagehandOptions` and `headless`, and derives the browser plugin from them - so a pool built here always
 * matches the crawler it is given to, and configuring one never means assembling a {@apilink StagehandPlugin}
 * by hand.
 *
 * **Example usage:**
 *
 * ```javascript
 * const crawler = new StagehandCrawler({
 *     browserPool: stagehandBrowserPool({
 *         maxOpenPagesPerBrowser: 1,
 *         stagehandOptions: { model: 'openai/gpt-4.1-mini' },
 *     }),
 *     requestHandler: async ({ page }) => { ... },
 * });
 * ```
 *
 * The returned pool is *not* torn down by the crawler, which is what makes it shareable between crawlers.
 *
 * @category Browser management
 */
export function stagehandBrowserPool(options: StagehandBrowserPoolOptions = {}): StagehandBrowserPool {
    const { launchContext, stagehandOptions, headless, configuration, ...poolOptions } = options;

    return stagehandLauncher(launchContext, stagehandOptions, headless, configuration).createBrowserPool(poolOptions);
}

function stagehandLauncher(
    launchContext: StagehandLaunchContext = {},
    stagehandOptions: StagehandOptions = {},
    headless?: boolean,
    configuration?: Configuration,
): StagehandLauncher {
    return new StagehandLauncher(
        {
            ...launchContext,
            stagehandOptions,
            ...(headless == null ? {} : { launchOptions: { ...launchContext.launchOptions, headless } }),
        },
        configuration,
    );
}
