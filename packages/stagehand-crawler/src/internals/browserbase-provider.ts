import type { V3Options } from '@browserbasehq/stagehand';
import { RemoteBrowserProvider } from '@crawlee/browser-pool';

/** @internal */
export type HostedStagehandOptions = Pick<V3Options, 'apiKey' | 'projectId' | 'browserbaseSessionID'> & {
    env: 'BROWSERBASE';
};

const API_URL = 'https://api.browserbase.com/v1/sessions';

/** Options of {@apilink BrowserbaseProvider}. */
export interface BrowserbaseProviderOptions {
    /** Browserbase API key. Defaults to `BROWSERBASE_API_KEY`. */
    apiKey?: string;

    /** Browserbase project ID. Defaults to `BROWSERBASE_PROJECT_ID`. */
    projectId?: string;

    /**
     * Whether {@apilink StagehandCrawler} runs `act()`, `extract()` and `observe()` on Browserbase's hosted Stagehand
     * API rather than in your process. Other crawlers only use the browser and ignore this.
     * @default true
     */
    hostedInference?: boolean;

    /** Concurrent session limit of your Browserbase plan; see {@apilink RemoteBrowserProvider.maxOpenBrowsers}. */
    maxOpenBrowsers?: number;
}

/**
 * A {@apilink RemoteBrowserProvider} that creates one [Browserbase](https://browserbase.com/) session per browser and
 * releases it when the browser closes. Pass it as `remoteBrowser.endpoint`. Crawlee's proxy, if any, is handed to
 * Browserbase as an external proxy.
 *
 * ```ts
 * const crawler = new StagehandCrawler({
 *     remoteBrowser: { endpoint: new BrowserbaseProvider({ maxOpenBrowsers: 5 }) },
 *     async requestHandler({ page }) { ... },
 * });
 * ```
 */
export class BrowserbaseProvider extends RemoteBrowserProvider<{ id: string }> {
    readonly #apiKey: string;
    readonly #projectId: string;
    readonly #hostedInference: boolean;

    constructor(options: BrowserbaseProviderOptions = {}) {
        super();
        const apiKey = options.apiKey ?? process.env.BROWSERBASE_API_KEY;
        const projectId = options.projectId ?? process.env.BROWSERBASE_PROJECT_ID;
        if (!apiKey || !projectId) {
            throw new Error(
                'BrowserbaseProvider requires `apiKey` and `projectId` (or BROWSERBASE_API_KEY and BROWSERBASE_PROJECT_ID).',
            );
        }
        this.#apiKey = apiKey;
        this.#projectId = projectId;
        this.#hostedInference = options.hostedInference ?? true;
        this.maxOpenBrowsers = options.maxOpenBrowsers;
    }

    async connect({ proxyUrl }: { proxyUrl?: string } = {}) {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: this.#headers(),
            body: JSON.stringify({
                projectId: this.#projectId,
                ...(proxyUrl && { proxies: [externalProxy(proxyUrl)] }),
            }),
        });
        if (!response.ok) {
            throw new Error(`Failed to create a Browserbase session: ${response.status} ${response.statusText}`);
        }
        const session = (await response.json()) as { id: string; connectUrl: string };
        return { url: session.connectUrl, context: { id: session.id } };
    }

    override async release({ id }: { id: string }) {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'POST',
            headers: this.#headers(),
            body: JSON.stringify({ projectId: this.#projectId, status: 'REQUEST_RELEASE' }),
        });
        if (!response.ok) {
            throw new Error(`Failed to release Browserbase session ${id}: ${response.status} ${response.statusText}`);
        }
    }

    /**
     * Stagehand options that make it resume session `id` in hosted mode, or `undefined` when hosted inference is off.
     * @internal
     */
    hostedStagehandOptions({ id }: { id: string }): HostedStagehandOptions | undefined {
        if (!this.#hostedInference) return undefined;
        return {
            env: 'BROWSERBASE',
            apiKey: this.#apiKey,
            projectId: this.#projectId,
            browserbaseSessionID: id,
        };
    }

    #headers() {
        return { 'x-bb-api-key': this.#apiKey, 'Content-Type': 'application/json' };
    }
}

function externalProxy(proxyUrl: string) {
    const url = new URL(proxyUrl);
    return {
        type: 'external',
        server: `${url.protocol}//${url.host}`,
        ...(url.username && { username: decodeURIComponent(url.username) }),
        ...(url.password && { password: decodeURIComponent(url.password) }),
    };
}
