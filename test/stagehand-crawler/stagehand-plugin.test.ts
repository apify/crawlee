import { Stagehand } from '@browserbasehq/stagehand';
import { BrowserLaunchError, RemoteBrowserProvider } from '@crawlee/browser-pool';

import { BrowserbaseProvider } from '../../packages/stagehand-crawler/src/internals/browserbase-provider.js';
import playwright, { chromium } from 'playwright';

import { stagehandBrowserPool } from '../../packages/stagehand-crawler/src/internals/stagehand-browser-pool.js';
import { StagehandPlugin } from '../../packages/stagehand-crawler/src/internals/stagehand-plugin.js';

// Mock Stagehand
vi.mock('@browserbasehq/stagehand', () => {
    return {
        Stagehand: vi.fn().mockImplementation(function (config: any) {
            return {
                init: vi.fn().mockResolvedValue(undefined),
                close: vi.fn().mockResolvedValue(undefined),
                connectURL: vi
                    .fn()
                    .mockReturnValue(
                        config.localBrowserLaunchOptions?.cdpUrl ?? 'ws://localhost:9222/devtools/browser',
                    ),
                context: {
                    browser: vi.fn(() => null),
                },
            };
        }),
    };
});

// Mock Playwright's connectOverCDP
vi.mock('playwright', async () => {
    const actual = await vi.importActual('playwright');
    return {
        ...actual,
        chromium: {
            ...(actual as any).chromium,
            connectOverCDP: vi.fn().mockResolvedValue({
                close: vi.fn().mockResolvedValue(undefined),
                contexts: vi.fn().mockReturnValue([]),
                isConnected: vi.fn().mockReturnValue(true),
                on: vi.fn(),
            }),
        },
    };
});

describe('StagehandPlugin', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    test('should create plugin with default options', () => {
        const plugin = new StagehandPlugin(playwright.chromium, {
            stagehandOptions: {},
        });

        expect(plugin).toBeDefined();
        expect(plugin.name).toBe('StagehandPlugin');
    });

    test('should create plugin with Stagehand options', () => {
        const plugin = new StagehandPlugin(playwright.chromium, {
            stagehandOptions: {
                model: 'openai/gpt-4.1-mini',
                verbose: 1,
            },
        });

        expect(plugin).toBeDefined();
    });

    test('should create launch context', () => {
        const plugin = new StagehandPlugin(playwright.chromium, {
            stagehandOptions: {},
        });

        const launchContext = plugin.createLaunchContext();

        expect(launchContext).toBeDefined();
        expect(launchContext.browserPlugin).toBe(plugin);
    });

    test.each([
        ['socks5://user:pass@proxy.example.com:1080', 'socks5://proxy.example.com:1080'],
        ['socks://user:pass@proxy.example.com:1080', 'socks://proxy.example.com:1080'],
        ['http://user:pass@proxy.example.com:8080', 'http://proxy.example.com:8080'],
    ])('addProxyToLaunchOptions should set correct server for %s', async (proxyUrl, expectedServer) => {
        const plugin = new StagehandPlugin(playwright.chromium, {
            stagehandOptions: {},
        });
        const context = plugin.createLaunchContext({ proxyUrl });
        await (plugin as any).addProxyToLaunchOptions(context);
        expect(context.launchOptions!.proxy!.server).toEqual(expectedServer);
    });

    test('should create controller', () => {
        const plugin = new StagehandPlugin(playwright.chromium, {
            stagehandOptions: {},
        });

        const controller = plugin.createController();

        expect(controller).toBeDefined();
    });

    describe('remoteBrowser', () => {
        const endpoint = 'ws://remote.example:9222/devtools/browser';

        test('attaches Stagehand and Playwright to a static endpoint', async () => {
            const pool = stagehandBrowserPool({ remoteBrowser: { endpoint } });

            await pool.browserPlugins[0].launch();

            expect(Stagehand).toHaveBeenCalledWith(
                expect.objectContaining({
                    env: 'LOCAL',
                    localBrowserLaunchOptions: expect.objectContaining({ cdpUrl: endpoint }),
                }),
            );
            expect(chromium.connectOverCDP).toHaveBeenCalledWith(endpoint, undefined);
        });

        test('rejects a proxy, which Stagehand would ignore when attaching', async () => {
            const pool = stagehandBrowserPool({ remoteBrowser: { endpoint } });
            const plugin = pool.browserPlugins[0];

            await expect(
                plugin.launch(plugin.createLaunchContext({ proxyUrl: 'http://proxy.example.com:8000' })),
            ).rejects.toThrow(BrowserLaunchError);
            expect(Stagehand).not.toHaveBeenCalled();
        });

        test('lets a provider receive the proxy and releases its session on disconnect', async () => {
            const proxyUrl = 'http://proxy.example.com:8000';
            const provider = new (class extends RemoteBrowserProvider<{ id: string }> {
                connect = vi.fn(async () => ({ url: endpoint, context: { id: 'session-1' } }));
                override release = vi.fn(async () => {});
            })();
            const pool = stagehandBrowserPool({ remoteBrowser: { endpoint: provider } });
            const plugin = pool.browserPlugins[0];

            const browser = await plugin.launch(plugin.createLaunchContext({ proxyUrl }));

            expect(provider.connect).toHaveBeenCalledWith({ proxyUrl: 'http://proxy.example.com:8000' });
            expect(Stagehand).toHaveBeenCalledWith(
                expect.objectContaining({
                    localBrowserLaunchOptions: expect.objectContaining({ cdpUrl: endpoint }),
                }),
            );

            const onDisconnected = vi
                .mocked(browser.on)
                .mock.calls.filter(([event]) => event === 'disconnected')
                .map(([, listener]) => listener as () => Promise<void>);
            await Promise.all(onDisconnected.map(async (listener) => listener()));
            expect(provider.release).toHaveBeenCalledWith({ id: 'session-1' });
        });

        test('translates the deprecated env BROWSERBASE into a hosted Browserbase session', async () => {
            const fetchSpy = vi
                .spyOn(globalThis, 'fetch')
                .mockResolvedValue(Response.json({ id: 'bb-session', connectUrl: endpoint }));
            const pool = stagehandBrowserPool({
                stagehandOptions: { env: 'BROWSERBASE', apiKey: 'bb-key', projectId: 'bb-project' },
            });

            await pool.browserPlugins[0].launch();

            expect(fetchSpy).toHaveBeenCalledWith(
                'https://api.browserbase.com/v1/sessions',
                expect.objectContaining({
                    headers: expect.objectContaining({ 'x-bb-api-key': 'bb-key' }),
                    body: JSON.stringify({ projectId: 'bb-project' }),
                }),
            );
            const config = vi.mocked(Stagehand).mock.calls[0][0];
            expect(config).toMatchObject({
                env: 'BROWSERBASE',
                apiKey: 'bb-key',
                projectId: 'bb-project',
                browserbaseSessionID: 'bb-session',
            });
            // The Browserbase key must not double as the LLM key.
            expect(config.model).toBe('openai/gpt-4.1-mini');
            expect(config.localBrowserLaunchOptions).toBeUndefined();
            fetchSpy.mockRestore();
        });

        test('reports a failed Browserbase release', async () => {
            const fetchSpy = vi
                .spyOn(globalThis, 'fetch')
                .mockResolvedValue(new Response(null, { status: 500, statusText: 'Internal Server Error' }));
            const provider = new BrowserbaseProvider({ apiKey: 'bb-key', projectId: 'bb-project' });

            await expect(provider.release({ id: 'bb-session' })).rejects.toThrow(/bb-session: 500/);
            fetchSpy.mockRestore();
        });

        test('attaches locally to the session and forwards the proxy without hosted inference', async () => {
            const fetchSpy = vi
                .spyOn(globalThis, 'fetch')
                .mockResolvedValue(Response.json({ id: 'bb-session', connectUrl: endpoint }));
            const provider = new BrowserbaseProvider({
                apiKey: 'bb-key',
                projectId: 'bb-project',
                hostedInference: false,
            });
            const plugin = stagehandBrowserPool({ remoteBrowser: { endpoint: provider } }).browserPlugins[0];

            await plugin.launch(plugin.createLaunchContext({ proxyUrl: 'http://user:p%40ss@proxy.example.com:8000' }));

            expect(JSON.parse(fetchSpy.mock.calls[0][1]!.body as string)).toEqual({
                projectId: 'bb-project',
                proxies: [
                    { type: 'external', server: 'http://proxy.example.com:8000', username: 'user', password: 'p@ss' },
                ],
            });
            expect(vi.mocked(Stagehand).mock.calls[0][0]).toMatchObject({
                env: 'LOCAL',
                localBrowserLaunchOptions: { cdpUrl: endpoint },
            });
            fetchSpy.mockRestore();
        });

        test('rejects env BROWSERBASE combined with remoteBrowser', () => {
            expect(() =>
                stagehandBrowserPool({
                    remoteBrowser: { endpoint },
                    stagehandOptions: { env: 'BROWSERBASE', apiKey: 'bb-key', projectId: 'bb-project' },
                }),
            ).toThrow(/remoteBrowser/);
        });
    });
});
