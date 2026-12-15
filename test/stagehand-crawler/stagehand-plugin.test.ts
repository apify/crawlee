import playwright, { chromium } from 'playwright';

import { StagehandPlugin } from '../../packages/stagehand-crawler/src/internals/stagehand-plugin.js';

// Mock Stagehand
vi.mock('@browserbasehq/stagehand', () => {
    return {
        Stagehand: vi.fn().mockImplementation(function (config: any) {
            const cdpUrl = config?.localBrowserLaunchOptions?.cdpUrl ?? 'ws://localhost:9222/devtools/browser';
            return {
                init: vi.fn().mockResolvedValue(undefined),
                close: vi.fn().mockResolvedValue(undefined),
                connectURL: vi.fn().mockReturnValue(cdpUrl),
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
            stagehandOptions: {
                env: 'LOCAL',
            },
        });

        expect(plugin).toBeDefined();
        expect(plugin.name).toBe('StagehandPlugin');
    });

    test('should create plugin with Stagehand options', () => {
        const plugin = new StagehandPlugin(playwright.chromium, {
            stagehandOptions: {
                env: 'LOCAL',
                model: 'openai/gpt-4.1-mini',
                verbose: 1,
            },
        });

        expect(plugin).toBeDefined();
    });

    test('should create plugin with Browserbase options', () => {
        const plugin = new StagehandPlugin(playwright.chromium, {
            stagehandOptions: {
                env: 'BROWSERBASE',
                apiKey: 'test-key',
                projectId: 'test-project',
            },
        });

        expect(plugin).toBeDefined();
    });

    test('should create launch context', () => {
        const plugin = new StagehandPlugin(playwright.chromium, {
            stagehandOptions: {
                env: 'LOCAL',
            },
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
            stagehandOptions: {
                env: 'LOCAL',
            },
        });
        const context = plugin.createLaunchContext({ proxyUrl });
        await (plugin as any).addProxyToLaunchOptions(context);
        expect(context.launchOptions!.proxy!.server).toEqual(expectedServer);
    });

    test('should create controller', () => {
        const plugin = new StagehandPlugin(playwright.chromium, {
            stagehandOptions: {
                env: 'LOCAL',
            },
        });

        const controller = plugin.createController();

        expect(controller).toBeDefined();
    });

    test('forwards cdpUrl to Stagehand localBrowserLaunchOptions and marks launchContext as remote', async () => {
        const { Stagehand } = await import('@browserbasehq/stagehand');
        const cdpUrl = 'ws://remote-browser.example.com:9222/devtools/browser/abc';
        const plugin = new StagehandPlugin(playwright.chromium, {
            cdpUrl,
            launchOptions: {
                headless: false,
                args: ['--some-local-arg'],
            },
            stagehandOptions: {
                env: 'LOCAL',
                model: 'openai/gpt-4.1-mini',
            },
        });

        const launchContext = plugin.createLaunchContext();
        expect(launchContext.isRemote).toBe(true);

        await plugin.launch(launchContext);

        expect(Stagehand).toHaveBeenCalledWith(
            expect.objectContaining({
                env: 'LOCAL',
                model: 'openai/gpt-4.1-mini',
                localBrowserLaunchOptions: { cdpUrl },
            }),
        );
        expect(chromium.connectOverCDP).toHaveBeenCalledWith(cdpUrl);
    });

    test('rejects launching with cdpUrl when a proxy is set on launchContext', async () => {
        const plugin = new StagehandPlugin(playwright.chromium, {
            cdpUrl: 'ws://remote-browser.example.com:9222/devtools/browser/abc',
            stagehandOptions: {
                env: 'LOCAL',
            },
        });

        await expect(
            plugin.launch(plugin.createLaunchContext({ proxyUrl: 'http://user:pass@proxy.example.com:8080' })),
        ).rejects.toThrow(/remoteBrowser.*proxy/i);
    });
});
