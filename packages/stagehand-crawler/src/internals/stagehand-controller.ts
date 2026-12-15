import type { Stagehand } from '@browserbasehq/stagehand';
import { BrowserController } from '@crawlee/browser-pool';
import { serviceLocator } from '@crawlee/core';
import type { Cookie } from '@crawlee/types';
import { sleep } from '@crawlee/utils';
import type { Browser as PlaywrightBrowser, BrowserType, LaunchOptions, Page } from 'playwright';

import type { StagehandPlugin } from './stagehand-plugin.js';

/**
 * StagehandController manages the lifecycle of a Stagehand-controlled browser for Crawlee's BrowserPool.
 *
 * This controller bridges Crawlee's browser management system with Stagehand:
 * - Created by StagehandPlugin when a new browser is needed
 * - Provides page creation via Playwright (connected to Stagehand's browser via CDP)
 * - Exposes the Stagehand instance so crawling context can access AI methods (act/extract/observe)
 * - Handles browser cleanup by delegating to Stagehand's close method
 *
 * Proxy authentication is handled transparently via anonymizeProxy in the plugin layer.
 *
 * @ignore
 */
export class StagehandController extends BrowserController<BrowserType, LaunchOptions, PlaywrightBrowser> {
    #stagehand: Stagehand | null = null;
    readonly #stagehandInstances: WeakMap<PlaywrightBrowser, Stagehand>;

    constructor(browserPlugin: StagehandPlugin, stagehandInstances: WeakMap<PlaywrightBrowser, Stagehand>) {
        super(browserPlugin);
        this.#stagehandInstances = stagehandInstances;
    }

    /**
     * Gets the Stagehand instance associated with this controller's browser.
     */
    getStagehand(): Stagehand {
        if (!this.#stagehand) {
            this.#stagehand = this.#stagehandInstances.get(this.browser)!;
            if (!this.#stagehand) {
                throw new Error('Stagehand instance not found for browser');
            }
        }
        return this.#stagehand;
    }

    /**
     * Creates a new page using the browser's default context.
     * We use Playwright's browser API directly since we connected via CDP.
     */
    protected override async _newPage(_contextOptions?: unknown): Promise<Page> {
        try {
            // Get the default context from the Playwright browser (connected via CDP)
            const contexts = this.browser.contexts();
            if (contexts.length === 0) {
                throw new Error('No browser context available');
            }

            const context = contexts[0];
            const page = await context.newPage();

            // Track active pages
            page.once('close', () => {
                this.registerPageClosed(page);
            });

            try {
                await this.#waitForStagehandToRegisterPage(page);
            } catch (error) {
                await page.close().catch(() => {});
                throw error;
            }

            return page;
        } catch (error) {
            throw new Error(`Failed to create new page: ${error instanceof Error ? error.message : String(error)}`, {
                cause: error,
            });
        }
    }

    /**
     * Waits until Stagehand knows about the page, so that `act()`/`extract()`/`observe()` can resolve it.
     *
     * Stagehand only learns about pages from CDP `Target.attachedToTarget` events on its own connection,
     * and it maps them by main frame id. We create pages through a separate `connectOverCDP()` handle, so
     * `context.newPage()` resolves before Stagehand has processed that event — the page is unresolvable for
     * a short window, and the AI methods fail with 'Failed to resolve V3 Page from Playwright page'.
     * Stagehand's own `newPage()` polls for the same reason.
     */
    async #waitForStagehandToRegisterPage(page: Page, timeoutMs = 10_000): Promise<void> {
        const stagehand = this.getStagehand();
        const mainFrameId = await this.#getMainFrameId(page);
        const deadline = Date.now() + timeoutMs;

        while (Date.now() < deadline) {
            if (stagehand.context.resolvePageByMainFrameId(mainFrameId)) {
                return;
            }

            await sleep(25);
        }

        // Stagehand skips registration entirely when it cannot install its helper script into the page's CDP
        // session, so this is not always just a slow attach - it can never resolve.
        throw new Error(`Stagehand did not register the page within ${timeoutMs}ms`);
    }

    /**
     * Reads the page's main frame id, which is the key Stagehand resolves pages by.
     */
    async #getMainFrameId(page: Page): Promise<string> {
        const cdpSession = await page.context().newCDPSession(page);

        try {
            const { frameTree } = await cdpSession.send('Page.getFrameTree');
            return frameTree.frame.id;
        } finally {
            await cdpSession.detach().catch(() => {});
        }
    }

    /**
     * Normalizes proxy options for Playwright.
     */
    normalizeProxyOptions(proxyUrl: string | undefined, pageOptions: any): Record<string, unknown> {
        if (!proxyUrl) {
            return {};
        }

        const url = new URL(proxyUrl);
        const username = decodeURIComponent(url.username);
        const password = decodeURIComponent(url.password);

        return {
            proxy: {
                server: `${url.protocol}//${url.host}`,
                username,
                password,
                bypass: pageOptions?.proxy?.bypass,
            },
        };
    }

    /**
     * Sets cookies in the browser context.
     * Uses Playwright's browser context API directly.
     */
    protected override async _setCookies(page: Page, cookies: Cookie[]): Promise<void> {
        try {
            const context = page.context();
            await context.addCookies(cookies);
        } catch {
            // Silently skip if not supported
        }
    }

    /**
     * Gets cookies from the browser context.
     * Uses Playwright's browser context API directly.
     */
    protected override async _getCookies(page: Page): Promise<Cookie[]> {
        try {
            const context = page.context();
            const cookies = await context.cookies();
            return cookies as Cookie[];
        } catch {
            return [];
        }
    }

    /**
     * Closes the browser and cleans up Stagehand resources.
     */
    protected override async _close(): Promise<void> {
        const stagehand = this.getStagehand();

        try {
            await stagehand.close();
        } catch (error) {
            serviceLocator.getLogger().error('Error closing Stagehand', { error });
        } finally {
            // Stagehand leaves an attached remote browser (and our Playwright CDP handle) open on close,
            // so always close our own Playwright CDP connection as well.
            try {
                await this.browser?.close();
            } catch {
                // Ignore errors if the browser connection is already closed
            }
        }
    }

    /**
     * Kills the browser process forcefully.
     */
    protected override async _kill(): Promise<void> {
        const stagehand = this.getStagehand();

        try {
            await stagehand.close({ force: true });
        } catch {
            // Ignore errors during force close
        } finally {
            try {
                await this.browser?.close();
            } catch {
                // Ignore errors if the browser connection is already closed
            }
        }
    }
}
