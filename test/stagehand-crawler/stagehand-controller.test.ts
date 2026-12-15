import { serviceLocator } from '@crawlee/core';

import { StagehandController } from '../../packages/stagehand-crawler/src/internals/stagehand-controller.js';
import type { StagehandPlugin } from '../../packages/stagehand-crawler/src/internals/stagehand-plugin.js';

describe('StagehandController', () => {
    let mockPlugin: StagehandPlugin;
    let mockStagehand: any;
    let mockBrowser: any;
    let stagehandInstances: WeakMap<any, any>;

    beforeEach(() => {
        // Create mock browser
        mockBrowser = {
            newContext: vi.fn().mockResolvedValue({
                newPage: vi.fn().mockResolvedValue({
                    goto: vi.fn(),
                    close: vi.fn(),
                    context: vi.fn().mockReturnValue({
                        cookies: vi.fn().mockResolvedValue([]),
                        addCookies: vi.fn().mockResolvedValue(undefined),
                    }),
                }),
                close: vi.fn(),
            }),
            close: vi.fn(),
            contexts: vi.fn().mockReturnValue([]),
            isConnected: vi.fn().mockReturnValue(true),
        };

        // Create mock Stagehand
        mockStagehand = {
            close: vi.fn().mockResolvedValue(undefined),
            context: {
                newPage: vi.fn().mockResolvedValue({
                    goto: vi.fn(),
                    close: vi.fn(),
                    context: vi.fn().mockReturnValue({
                        cookies: vi.fn().mockResolvedValue([]),
                        addCookies: vi.fn().mockResolvedValue(undefined),
                    }),
                }),
            },
        };

        // Create WeakMap to store Stagehand instances
        stagehandInstances = new WeakMap();
        stagehandInstances.set(mockBrowser, mockStagehand);

        // Create mock plugin
        mockPlugin = {
            name: 'StagehandPlugin',
        } as any;
    });

    afterEach(() => {
        vi.clearAllMocks();
    });

    test('should create controller', () => {
        const controller = new StagehandController(mockPlugin, stagehandInstances);

        expect(controller).toBeDefined();
    });

    test('should get Stagehand instance', () => {
        const controller = new StagehandController(mockPlugin, stagehandInstances);
        (controller as any).browser = mockBrowser;

        const stagehand = controller.getStagehand();

        expect(stagehand).toBe(mockStagehand);
    });

    test('should throw error if Stagehand instance not found', () => {
        const controller = new StagehandController(mockPlugin, new WeakMap());
        (controller as any).browser = mockBrowser;

        expect(() => controller.getStagehand()).toThrow('Stagehand instance not found for browser');
    });

    test('should set cookies (stubbed - Stagehand v3 limitation)', async () => {
        const controller = new StagehandController(mockPlugin, stagehandInstances);

        const mockPage: any = {};

        const cookies = [
            {
                name: 'test_cookie',
                value: 'test_value',
                domain: 'example.com',
                path: '/',
                expires: 1234567890,
                httpOnly: true,
                secure: true,
                sameSite: 'Lax' as const,
            },
        ];

        // Should complete without error even though it doesn't actually set cookies
        // This is a known limitation - Stagehand v3 doesn't have cookie management APIs
        await expect((controller as any)._setCookies(mockPage, cookies)).resolves.toBeUndefined();
    });

    test('should get cookies (stubbed - Stagehand v3 limitation)', async () => {
        const controller = new StagehandController(mockPlugin, stagehandInstances);

        const mockPage: any = {};

        // Should return empty array since Stagehand v3 doesn't have cookie management APIs
        // This is a known limitation tracked in GitHub issue #1250
        const cookies = await (controller as any)._getCookies(mockPage);

        expect(cookies).toEqual([]);
    });

    test('should handle cookies without expiration (stubbed - Stagehand v3 limitation)', async () => {
        const controller = new StagehandController(mockPlugin, stagehandInstances);

        const mockPage: any = {};

        // Should return empty array since Stagehand v3 doesn't have cookie management APIs
        const cookies = await (controller as any)._getCookies(mockPage);

        expect(cookies).toEqual([]);
    });

    test('should close Stagehand and Playwright CDP browser connection on controller close', async () => {
        const controller = new StagehandController(mockPlugin, stagehandInstances);
        (controller as any).browser = mockBrowser;

        await (controller as any)._close();

        expect(mockStagehand.close).toHaveBeenCalled();
        expect(mockBrowser.close).toHaveBeenCalled();
    });

    test('should handle close errors gracefully and still close Playwright browser connection', async () => {
        mockStagehand.close = vi.fn().mockRejectedValue(new Error('Close failed'));

        const controller = new StagehandController(mockPlugin, stagehandInstances);
        (controller as any).browser = mockBrowser;

        // Mock logger.error to prevent output and verify it's called
        const logger = serviceLocator.getLogger();
        const logErrorSpy = vi.spyOn(logger, 'error').mockImplementation(() => {});

        // Should not throw
        await expect((controller as any)._close()).resolves.toBeUndefined();

        // Verify error was logged and browser connection was still closed
        expect(logErrorSpy).toHaveBeenCalledWith('Error closing Stagehand', { error: expect.any(Error) });
        expect(mockBrowser.close).toHaveBeenCalled();

        logErrorSpy.mockRestore();
    });

    test('should kill Stagehand and close Playwright CDP browser connection on controller kill', async () => {
        const controller = new StagehandController(mockPlugin, stagehandInstances);
        (controller as any).browser = mockBrowser;

        await (controller as any)._kill();

        expect(mockStagehand.close).toHaveBeenCalledWith({ force: true });
        expect(mockBrowser.close).toHaveBeenCalled();
    });

    test('should handle kill errors gracefully and still close Playwright browser connection', async () => {
        mockStagehand.close = vi.fn().mockRejectedValue(new Error('Kill failed'));

        const controller = new StagehandController(mockPlugin, stagehandInstances);
        (controller as any).browser = mockBrowser;

        // Should not throw
        await expect((controller as any)._kill()).resolves.toBeUndefined();
        expect(mockBrowser.close).toHaveBeenCalled();
    });

    describe('newPage', () => {
        let mockCdpSession: any;
        let mockPage: any;

        beforeEach(() => {
            mockCdpSession = {
                send: vi.fn().mockResolvedValue({ frameTree: { frame: { id: 'MAIN_FRAME_1' } } }),
                detach: vi.fn().mockResolvedValue(undefined),
            };

            mockPage = {
                once: vi.fn(),
                close: vi.fn().mockResolvedValue(undefined),
                context: vi.fn().mockReturnValue({
                    newCDPSession: vi.fn().mockResolvedValue(mockCdpSession),
                }),
            };

            mockBrowser.contexts = vi.fn().mockReturnValue([{ newPage: vi.fn().mockResolvedValue(mockPage) }]);
            mockStagehand.context.resolvePageByMainFrameId = vi.fn().mockReturnValue(undefined);
        });

        const createController = () => {
            const controller = new StagehandController(mockPlugin, stagehandInstances);
            controller.assignBrowser(mockBrowser, {} as never);
            controller.activate();

            return controller;
        };

        test('should not return the page before Stagehand registers it', async () => {
            // Stagehand registers pages from a CDP event, so the page is unresolvable for a short while.
            let attempts = 0;
            mockStagehand.context.resolvePageByMainFrameId = vi.fn(() =>
                ++attempts < 3 ? undefined : { v3Page: true },
            );

            const page = await createController().newPage();

            expect(page).toBe(mockPage);
            expect(attempts).toBe(3);
            expect(mockStagehand.context.resolvePageByMainFrameId).toHaveBeenCalledWith('MAIN_FRAME_1');
            expect(mockPage.close).not.toHaveBeenCalled();
        });

        test('should detach the CDP session used to read the main frame id', async () => {
            mockStagehand.context.resolvePageByMainFrameId = vi.fn().mockReturnValue({ v3Page: true });

            await createController().newPage();

            expect(mockCdpSession.send).toHaveBeenCalledWith('Page.getFrameTree');
            expect(mockCdpSession.detach).toHaveBeenCalled();
        });

        test('should close the page and fail when Stagehand never registers it', async () => {
            // The page never resolves, so the wait has to run to its full deadline - fake timers keep that
            // instant instead of stalling the test for the 10s default timeout.
            vi.useFakeTimers();

            try {
                const newPage = createController().newPage();
                const assertion = expect(newPage).rejects.toThrow(
                    'Failed to create new page: Stagehand did not register the page within 10000ms',
                );

                await vi.advanceTimersByTimeAsync(10_100);
                await assertion;
            } finally {
                vi.useRealTimers();
            }

            expect(mockPage.close).toHaveBeenCalled();
        });
    });

    // Note: Proxy authentication is now handled at the plugin level using anonymizeProxySugar
    // from proxy-chain, which creates a local proxy that handles auth transparently.
    // See stagehand-plugin.ts for the implementation.
});
