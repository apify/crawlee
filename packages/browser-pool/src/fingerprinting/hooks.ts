import type { ISession, SessionFingerprint } from '@crawlee/types';
import type { BrowserFingerprintWithHeaders } from 'fingerprint-generator';
import type { FingerprintInjector } from 'fingerprint-injector';

import type { BrowserController } from '../abstract-classes/browser-controller.js';
import type { BrowserPool } from '../browser-pool.js';
import type { LaunchContext } from '../launch-context.js';
import { PlaywrightPlugin } from '../playwright/playwright-plugin.js';
import { PuppeteerPlugin } from '../puppeteer/puppeteer-plugin.js';
import type { FingerprintGeneratorOptions } from './types.js';
import { getGeneratorDefaultOptions } from './utils.js';

const PROFILE_OPTIONS = ['browsers', 'browserListQuery', 'operatingSystems', 'devices', 'screen'] as const;

function applySessionHints(
    base: FingerprintGeneratorOptions,
    fingerprint?: SessionFingerprint,
): FingerprintGeneratorOptions {
    if (!fingerprint) return base;
    return {
        ...base,
        ...(fingerprint.browser ? { browsers: [{ name: fingerprint.browser }] } : {}),
        ...(fingerprint.platform ? { operatingSystems: [fingerprint.platform] } : {}),
        ...(fingerprint.device ? { devices: [fingerprint.device] } : {}),
    };
}

/**
 * @internal
 */
export function createFingerprintPreLaunchHook(browserPool: BrowserPool<any, any, any, any, any>) {
    const {
        fingerprintGenerator,
        fingerprintCache,
        fingerprintOptions: { fingerprintGeneratorOptions },
    } = browserPool;
    // A session's hints describe one whole profile, so options that pick any part of it replace all of them:
    // with only the browser taken from the options, a mobile hint would still make the fingerprint mobile.
    const useSessionHints = !PROFILE_OPTIONS.some((key) => fingerprintGeneratorOptions?.[key]);

    return (_pageId: string, launchContext: LaunchContext) => {
        // Remote browsers may have their own fingerprinting — skip local fingerprint injection
        if (launchContext.isRemote) return;

        const { useIncognitoPages } = launchContext;
        const session = launchContext.session as ISession | undefined;
        const cacheKey = session?.id ?? launchContext.proxyUrl;
        const { launchOptions }: { launchOptions: any } = launchContext;

        let fingerprint: BrowserFingerprintWithHeaders;

        if (cacheKey && fingerprintCache?.has(cacheKey)) {
            fingerprint = fingerprintCache.get(cacheKey)!;
        } else {
            const baseOptions = fingerprintGeneratorOptions || getGeneratorDefaultOptions(launchContext);
            const finalOptions = useSessionHints ? applySessionHints(baseOptions, session?.fingerprint) : baseOptions;
            fingerprint = fingerprintGenerator!.getFingerprint(finalOptions);
            if (cacheKey) fingerprintCache?.set(cacheKey, fingerprint);
        }

        // `fingerprint` is a declared field, so it cannot go through `extend()` (which rejects reserved names)
        launchContext.fingerprint = fingerprint;

        if (useIncognitoPages) {
            return;
        }
        const {
            navigator: { userAgent },
            screen,
        } = fingerprint.fingerprint!;

        launchOptions.userAgent = userAgent;

        launchOptions.viewport = {
            width: screen.width,
            height: screen.height,
        };
    };
}

/**
 * @internal
 */
export function createPrePageCreateHook() {
    return (_pageId: string, browserController: BrowserController, pageOptions: any): void => {
        const { launchContext, browserPlugin } = browserController;
        if (launchContext.isRemote) return;
        const { fingerprint } = launchContext.fingerprint!;

        if (launchContext.useIncognitoPages && browserPlugin instanceof PlaywrightPlugin && pageOptions) {
            pageOptions.userAgent ??= fingerprint.navigator.userAgent;
            pageOptions.viewport ??= {
                width: fingerprint.screen.width,
                height: fingerprint.screen.height,
            };
        }
    };
}

/**
 * @internal
 */
export function createPostPageCreateHook(fingerprintInjector: FingerprintInjector) {
    return async (page: any, browserController: BrowserController): Promise<void> => {
        const { browserPlugin, launchContext } = browserController;
        if (launchContext.isRemote) return;
        const fingerprint = launchContext.fingerprint!;

        // TODO this will require refactoring, we should use common API instead of branching based on plugin type,
        //  and there should be no public methods specific to some browser.
        if (browserPlugin instanceof PlaywrightPlugin) {
            const { useIncognitoPages, isFingerprintInjected } = launchContext;

            if (isFingerprintInjected) {
                // If not incognitoPages are used we would add the injection script over and over which could cause memory leaks.
                return;
            }

            const context = page.context();
            await fingerprintInjector.attachFingerprintToPlaywright(context, fingerprint);

            if (!useIncognitoPages) {
                // There is only one context
                // We would add the injection script over and over which could cause memory/cpu leaks.
                launchContext.extend({ isFingerprintInjected: true });
            }
        } else if (browserPlugin instanceof PuppeteerPlugin) {
            await fingerprintInjector.attachFingerprintToPuppeteer(page, fingerprint);
        }
    };
}
