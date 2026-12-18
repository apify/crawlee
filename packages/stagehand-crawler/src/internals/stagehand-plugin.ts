import type { Stagehand, V3Options } from '@browserbasehq/stagehand';
import type {
    BrowserController,
    BrowserPluginOptions,
    CreateLaunchContextOptions,
    LaunchContext,
    RemoteBrowserOptions,
} from '@crawlee/browser-pool';
import { anonymizeProxySugar, BrowserLaunchError, BrowserPlugin, connectRemoteBrowser } from '@crawlee/browser-pool';
import { serviceLocator } from '@crawlee/core';
import type { Browser as PlaywrightBrowser, BrowserType, LaunchOptions } from 'playwright';
// Stagehand is built on CDP (Chrome DevTools Protocol), which only works with Chromium-based browsers.
// Firefox and WebKit are not supported by Stagehand.
import { chromium } from 'playwright';

import { BrowserbaseProvider, type HostedStagehandOptions } from './browserbase-provider.js';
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
     * Attach Stagehand to a remote Chromium browser instead of launching one; see
     * {@apilink BrowserCrawlerOptions.remoteBrowser|`remoteBrowser`}. Launch options do not apply to an attached
     * browser, and it is left running when Stagehand closes.
     */
    remoteBrowser?: RemoteBrowserOptions;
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
    readonly #remoteBrowser?: RemoteBrowserOptions;
    readonly #stagehandInstances: WeakMap<PlaywrightBrowser, Stagehand> = new WeakMap();

    constructor(library: BrowserType, options: StagehandPluginOptions = {}) {
        super(library, options);
        this.#stagehandOptions = options.stagehandOptions ?? {};
        this.#remoteBrowser = options.remoteBrowser;
    }

    /** An attached browser is not ours to fingerprint. */
    override createLaunchContext(
        options: CreateLaunchContextOptions<BrowserType, LaunchOptions, PlaywrightBrowser> = {},
    ): LaunchContext<BrowserType, LaunchOptions, PlaywrightBrowser> {
        return super.createLaunchContext({ ...options, isRemote: this.#remoteBrowser !== undefined });
    }

    /**
     * Launches a browser using Stagehand (or attaches it to `remoteBrowser`) and connects Playwright to it via CDP.
     */
    protected async _launch(launchContext: LaunchContext<BrowserType>): Promise<PlaywrightBrowser> {
        const remote = this.#remoteBrowser;
        if (!remote) {
            return this.#start(launchContext);
        }

        // Function endpoints and providers receive the proxy; a static endpoint has nowhere to apply it.
        if (typeof remote.endpoint === 'string' && launchContext.proxyUrl) {
            throw new BrowserLaunchError(
                'StagehandCrawler cannot use a proxy with a static `remoteBrowser.endpoint`: Stagehand ignores launch options when attaching to an existing browser.',
            );
        }

        return connectRemoteBrowser(remote, launchContext.proxyUrl, this.log, async (cdpUrl, context) =>
            this.#start(launchContext, {
                cdpUrl,
                hosted:
                    remote.endpoint instanceof BrowserbaseProvider
                        ? remote.endpoint.hostedStagehandOptions(context as { id: string })
                        : undefined,
            }),
        );
    }

    async #start(
        launchContext: LaunchContext<BrowserType>,
        attach?: { cdpUrl: string; hosted?: HostedStagehandOptions },
    ): Promise<PlaywrightBrowser> {
        const { launchOptions = {} } = launchContext;

        // Import Stagehand dynamically to avoid peer dependency issues
        const { Stagehand } = await import('@browserbasehq/stagehand');

        // Use anonymizeProxy to handle proxy authentication transparently
        const [anonymizedProxyUrl, closeAnonymizedProxy] = await anonymizeProxySugar(
            attach ? undefined : launchContext.proxyUrl,
            undefined,
            undefined,
            { ignoreProxyCertificate: launchContext.ignoreProxyCertificate },
        );

        // Stagehand expects the LLM API key inside the model config
        let modelConfig = this.#stagehandOptions.model;
        if (this.#stagehandOptions.apiKey) {
            const modelName = typeof modelConfig === 'string' ? modelConfig : modelConfig?.modelName;
            modelConfig = {
                ...(typeof modelConfig === 'object' ? modelConfig : {}),
                ...(modelName ? { modelName } : {}),
                apiKey: this.#stagehandOptions.apiKey,
            } as any;
        }

        const stagehandConfig: V3Options = {
            ...this.#stagehandOptions,
            model: modelConfig,
            // Hosted mode resumes the provider's Browserbase session; otherwise Stagehand launches or attaches locally.
            ...(attach?.hosted ?? {
                env: 'LOCAL',
                localBrowserLaunchOptions: {
                    cdpUrl: attach?.cdpUrl,
                    headless: launchOptions.headless,
                    args: launchOptions.args,
                    executablePath: launchOptions.executablePath,
                    proxy: anonymizedProxyUrl ? { server: anonymizedProxyUrl } : launchOptions.proxy,
                    viewport: (launchOptions as Record<string, unknown>).viewport as {
                        width: number;
                        height: number;
                    },
                },
            }),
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

            const browser = await chromium.connectOverCDP(cdpUrl, this.#remoteBrowser?.connectOptions);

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
