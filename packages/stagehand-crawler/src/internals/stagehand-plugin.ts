import type { Stagehand, V3Options } from '@browserbasehq/stagehand';
import type {
    BrowserController,
    BrowserPluginOptions,
    CreateLaunchContextOptions,
    LaunchContext,
} from '@crawlee/browser-pool';
import { anonymizeProxySugar, BrowserPlugin } from '@crawlee/browser-pool';
import { serviceLocator } from '@crawlee/core';
import type { Browser as PlaywrightBrowser, BrowserType, LaunchOptions } from 'playwright';
// Stagehand is built on CDP (Chrome DevTools Protocol), which only works with Chromium-based browsers.
// Firefox and WebKit are not supported by Stagehand.
import { chromium } from 'playwright';

import { StagehandController } from './stagehand-controller.js';
import type { StagehandOptions } from './stagehand-crawler.js';

/**
 * Options for StagehandPlugin initialization.
 */
export interface StagehandPluginOptions extends BrowserPluginOptions<LaunchOptions> {
    /**
     * Stagehand-specific configuration options.
     */
    stagehandOptions?: StagehandOptions;

    /**
     * Static CDP URL to attach Stagehand to an existing remote browser instead of launching locally.
     */
    cdpUrl?: string;
}

/**
 * StagehandPlugin integrates Stagehand with Crawlee's BrowserPool.
 *
 * Architecture:
 * - Stagehand launches and manages the browser
 * - We connect Playwright to the same browser via CDP to get a compatible handle
 * - AI operations (extract, act, observe) pass the specific page via the `page` option
 *   for correct concurrent page support
 *
 * Limitations:
 * - Only Chromium is supported (Stagehand uses CDP)
 * - Some fingerprinting options may not be fully applied (Stagehand controls browser launch)
 */
export class StagehandPlugin extends BrowserPlugin<BrowserType, LaunchOptions, PlaywrightBrowser> {
    readonly #stagehandOptions: StagehandOptions;
    readonly #cdpUrl?: string;
    readonly #stagehandInstances: WeakMap<PlaywrightBrowser, Stagehand> = new WeakMap();

    constructor(library: BrowserType, options: StagehandPluginOptions = {}) {
        super(library, options);
        this.#stagehandOptions = options.stagehandOptions ?? {};
        this.#cdpUrl = options.cdpUrl;
    }

    override createLaunchContext(
        options: CreateLaunchContextOptions<BrowserType, LaunchOptions, PlaywrightBrowser> = {},
    ): LaunchContext<BrowserType, LaunchOptions, PlaywrightBrowser> {
        return super.createLaunchContext(this.#cdpUrl ? { ...options, isRemote: true } : options);
    }

    override async launch(
        launchContext: LaunchContext<BrowserType, LaunchOptions, PlaywrightBrowser> = this.createLaunchContext(),
    ): Promise<PlaywrightBrowser> {
        if (this.#cdpUrl) {
            return this._launch(launchContext);
        }

        return super.launch(launchContext);
    }

    /**
     * Launches a browser using Stagehand and connects Playwright to it via CDP.
     */
    protected async _launch(
        launchContext: LaunchContext<BrowserType, LaunchOptions, PlaywrightBrowser>,
    ): Promise<PlaywrightBrowser> {
        const { launchOptions = {}, proxyUrl } = launchContext;

        if (this.#cdpUrl && (proxyUrl || launchOptions.proxy)) {
            throw new Error(
                'StagehandPlugin: `remoteBrowser` cannot be combined with a proxy because Stagehand ignores launch options when attaching to an existing browser.',
            );
        }

        // Import Stagehand dynamically to avoid peer dependency issues
        const { Stagehand } = await import('@browserbasehq/stagehand');

        const isLocal = this.#stagehandOptions.env === 'LOCAL' || !this.#stagehandOptions.env;

        // Use anonymizeProxy to handle proxy authentication transparently
        const [anonymizedProxyUrl, closeAnonymizedProxy] = await anonymizeProxySugar(proxyUrl, undefined, undefined, {
            ignoreProxyCertificate: launchContext.ignoreProxyCertificate,
        });

        // Build model configuration
        // For LOCAL env, we merge apiKey into the model config since Stagehand expects it there
        let modelConfig = this.#stagehandOptions.model;
        if (isLocal && this.#stagehandOptions.apiKey) {
            const modelName = typeof modelConfig === 'string' ? modelConfig : modelConfig?.modelName;
            modelConfig = {
                ...(typeof modelConfig === 'object' ? modelConfig : {}),
                ...(modelName ? { modelName } : {}),
                apiKey: this.#stagehandOptions.apiKey,
            } as any;
        }

        // Build Stagehand configuration by spreading our options and adding launch options
        const stagehandConfig: V3Options = {
            ...this.#stagehandOptions,
            env: this.#stagehandOptions.env ?? 'LOCAL',
            model: modelConfig,
            localBrowserLaunchOptions: isLocal
                ? this.#cdpUrl
                    ? { cdpUrl: this.#cdpUrl }
                    : {
                          headless: launchOptions.headless,
                          args: launchOptions.args,
                          executablePath: launchOptions.executablePath,
                          proxy: anonymizedProxyUrl ? { server: anonymizedProxyUrl } : launchOptions.proxy,
                          viewport: (launchOptions as Record<string, unknown>).viewport as {
                              width: number;
                              height: number;
                          },
                      }
                : undefined,
        };

        const stagehand = new Stagehand(stagehandConfig);

        try {
            // Initialize Stagehand (launches browser)
            await stagehand.init();

            // Get CDP URL and connect Playwright to the same browser
            const cdpUrl = stagehand.connectURL();
            if (!cdpUrl) {
                throw new Error('Failed to get CDP URL from Stagehand');
            }

            const browser = await chromium.connectOverCDP(cdpUrl);

            // Store the Stagehand instance for AI operations
            this.#stagehandInstances.set(browser, stagehand);

            // Handle browser disconnection - cleanup both Stagehand and anonymized proxy
            browser.on('disconnected', async () => {
                await this.#cleanupStagehand(browser);
                await closeAnonymizedProxy();
            });

            return browser;
        } catch (error) {
            // Clean up on failure
            await stagehand.close().catch(() => {});
            await closeAnonymizedProxy();

            const augmentedError = this.#augmentLaunchError(error, launchContext);
            serviceLocator.getLogger().error('Stagehand browser launch failed', { message: augmentedError.message });
            throw augmentedError;
        }
    }

    /**
     * Cleans up Stagehand instance when browser disconnects.
     */
    async #cleanupStagehand(browser: PlaywrightBrowser): Promise<void> {
        const stagehand = this.#stagehandInstances.get(browser);
        if (stagehand) {
            try {
                await stagehand.close();
            } catch {
                // Ignore cleanup errors
            }
            this.#stagehandInstances.delete(browser);
        }
    }

    /**
     * Creates a controller for the Stagehand browser.
     */
    override createController(): BrowserController<BrowserType, LaunchOptions, PlaywrightBrowser> {
        return new StagehandController(this, this.#stagehandInstances) as any;
    }

    /**
     * Adds proxy configuration to launch options.
     */
    protected async addProxyToLaunchOptions(launchContext: LaunchContext<BrowserType>): Promise<void> {
        launchContext.launchOptions ??= {};

        const { launchOptions, proxyUrl } = launchContext;

        if (proxyUrl) {
            const url = new URL(proxyUrl);

            launchOptions.proxy = {
                server: `${url.protocol}//${url.host}`,
                username: decodeURIComponent(url.username),
                password: decodeURIComponent(url.password),
            };
        }
    }

    /**
     * Determines if this is a Chromium-based browser.
     */
    protected isChromiumBasedBrowser(): boolean {
        const name = this.library?.name?.();
        return name === 'chromium';
    }

    /**
     * Augments launch errors with helpful context.
     */
    #augmentLaunchError(error: unknown, launchContext: LaunchContext<BrowserType>): Error {
        const message = error instanceof Error ? error.message : String(error);
        const model = this.#stagehandOptions.model;

        let helpText = '';

        if (typeof model === 'string') {
            const modelStr = model.toLowerCase();
            if (modelStr.startsWith('openai/')) {
                helpText += '\nNote: OpenAI models require apiKey option or OPENAI_API_KEY environment variable.';
            } else if (modelStr.startsWith('anthropic/')) {
                helpText += '\nNote: Anthropic models require apiKey option or ANTHROPIC_API_KEY environment variable.';
            } else if (modelStr.startsWith('google/')) {
                helpText += '\nNote: Google models require apiKey option or GOOGLE_API_KEY environment variable.';
            }
        }

        return new Error(
            `Stagehand browser launch failed: ${message}\n` +
                `Executable path: ${launchContext.launchOptions?.executablePath ?? 'default'}\n` +
                `Model: ${model}${helpText}`,
            { cause: error },
        );
    }
}
