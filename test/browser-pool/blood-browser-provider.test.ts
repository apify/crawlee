import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';

import { vi } from 'vitest';

const spawnMock = vi.hoisted(() => vi.fn());

vi.mock('node:child_process', () => ({
    spawn: spawnMock,
}));

import { BloodBrowserProvider } from '../../packages/browser-pool/src/blood-browser-provider.js';
import { RemotePlaywrightPlugin } from '../../packages/browser-pool/src/playwright/remote-playwright-plugin.js';
import { RemotePuppeteerPlugin } from '../../packages/browser-pool/src/puppeteer/remote-puppeteer-plugin.js';
import { RemoteBrowserProvider } from '../../packages/browser-pool/src/remote-browser-provider.js';

function createFakeChild(pid = 4242) {
    const child = new EventEmitter() as EventEmitter & {
        pid: number;
        stdout: PassThrough;
        stderr: PassThrough;
        exitCode: number | null;
        signalCode: NodeJS.Signals | null;
        kill: ReturnType<typeof vi.fn>;
    };
    child.pid = pid;
    child.stdout = new PassThrough();
    child.stderr = new PassThrough();
    child.exitCode = null;
    child.signalCode = null;
    child.kill = vi.fn((signal?: NodeJS.Signals) => {
        child.signalCode = signal ?? 'SIGTERM';
        queueMicrotask(() => child.emit('exit', null, child.signalCode));
        return true;
    });
    return child;
}

beforeEach(() => {
    spawnMock.mockReset();
    delete process.env.BLOOD_BROWSER_PATH;
});

describe('BloodBrowserProvider', () => {
    it('is an instance of RemoteBrowserProvider and validates options', () => {
        const provider = new BloodBrowserProvider({ maxOpenBrowsers: 3 });
        expect(provider).toBeInstanceOf(RemoteBrowserProvider);
        expect(provider.maxOpenBrowsers).toBe(3);

        expect(() => new BloodBrowserProvider({ port: -1 })).toThrow(RangeError);
        expect(() => new BloodBrowserProvider({ port: 70_000 })).toThrow(RangeError);
        expect(() => new BloodBrowserProvider({ port: 1.5 })).toThrow(RangeError);
        expect(() => new BloodBrowserProvider({ pageMemoryMb: 512 })).toThrow(RangeError);
        expect(() => new BloodBrowserProvider({ pageMemoryMb: 2048 })).toThrow(RangeError);
        expect(() => new BloodBrowserProvider({ startupTimeoutMs: 0 })).toThrow(RangeError);
    });

    it('spawns blood-browser serve --cdp and resolves the CDP WebSocket URL from stderr', async () => {
        const child = createFakeChild(9001);
        spawnMock.mockReturnValue(child);

        const provider = new BloodBrowserProvider({
            executablePath: '/opt/blood/blood-browser',
            host: '127.0.0.1',
            port: 0,
            pageMemoryMb: 1024,
            userAgent: 'CustomUA/1.0',
            ignoreCertificateErrors: true,
            args: ['--no-first-page'],
        });

        const connectPromise = provider.connect({ proxyUrl: 'http://user:pass@proxy.local:8080' });

        // Emit split chunks to verify buffered matching.
        child.stderr.write('Starting blood-browser...\nDevTools listening ');
        child.stderr.write('on ws://127.0.0.1:41234/devtools/browser/abc-123\n');

        const result = await connectPromise;

        expect(spawnMock).toHaveBeenCalledWith(
            '/opt/blood/blood-browser',
            [
                'serve',
                '--cdp',
                '--host=127.0.0.1',
                '--port=0',
                '--proxy-server=http://user:pass@proxy.local:8080',
                '--page-memory-mb=1024',
                '--user-agent=CustomUA/1.0',
                '--ignore-certificate-errors',
                '--no-first-page',
            ],
            { stdio: ['ignore', 'pipe', 'pipe'] },
        );
        expect(result.url).toBe('ws://127.0.0.1:41234/devtools/browser/abc-123');
        expect(result.context.pid).toBe(9001);
        expect(result.context.process).toBe(child);

        await provider.release(result.context);
        expect(child.kill).toHaveBeenCalledWith('SIGTERM');
    });

    it('resolves executablePath from BLOOD_BROWSER_PATH env var when option is omitted', async () => {
        process.env.BLOOD_BROWSER_PATH = '/usr/local/bin/blood-browser';
        const child = createFakeChild();
        spawnMock.mockReturnValue(child);

        const provider = new BloodBrowserProvider();
        const connectPromise = provider.connect();
        child.stdout.write('DevTools listening on ws://127.0.0.1:9222/devtools/browser/env-test\n');

        const { url, context } = await connectPromise;
        expect(spawnMock).toHaveBeenCalledWith(
            '/usr/local/bin/blood-browser',
            ['serve', '--cdp', '--host=127.0.0.1', '--port=0'],
            { stdio: ['ignore', 'pipe', 'pipe'] },
        );
        expect(url).toBe('ws://127.0.0.1:9222/devtools/browser/env-test');
        await provider.release(context);
    });

    it('passes --token and appends token query parameter to the WebSocket URL', async () => {
        const child = createFakeChild();
        spawnMock.mockReturnValue(child);

        const provider = new BloodBrowserProvider({ token: 'secret-token' });
        const connectPromise = provider.connect();
        child.stderr.write('DevTools listening on ws://127.0.0.1:9222/devtools/browser/tok-1\n');

        const { url, context } = await connectPromise;
        expect(spawnMock).toHaveBeenCalledWith(
            'blood-browser',
            ['serve', '--cdp', '--host=127.0.0.1', '--port=0', '--token=secret-token'],
            { stdio: ['ignore', 'pipe', 'pipe'] },
        );
        expect(url).toBe('ws://127.0.0.1:9222/devtools/browser/tok-1?token=secret-token');
        await provider.release(context);
    });

    it('throws a helpful install error on ENOENT', async () => {
        const child = createFakeChild();
        spawnMock.mockReturnValue(child);

        const provider = new BloodBrowserProvider({ executablePath: '/missing/blood-browser' });
        const connectPromise = provider.connect();

        const err = Object.assign(new Error('spawn ENOENT'), { code: 'ENOENT' });
        child.emit('error', err);

        await expect(connectPromise).rejects.toThrow(
            /Blood Browser executable not found at "\/missing\/blood-browser"/,
        );
        await expect(connectPromise).rejects.toThrow(/@context-dot-dev\/blood-browser/);
    });

    it('rejects with stderr details if Blood Browser exits before becoming ready', async () => {
        const child = createFakeChild();
        spawnMock.mockReturnValue(child);

        const provider = new BloodBrowserProvider();
        const connectPromise = provider.connect();

        child.stderr.write('blood-browser: address already in use\n');
        child.exitCode = 1;
        child.emit('exit', 1, null);

        await expect(connectPromise).rejects.toThrow(/exited before exposing a CDP endpoint \(exit code 1\)/);
        await expect(connectPromise).rejects.toThrow(/address already in use/);
    });

    it('times out and kills the child process when CDP URL is never printed', async () => {
        const child = createFakeChild();
        spawnMock.mockReturnValue(child);

        const provider = new BloodBrowserProvider({ startupTimeoutMs: 30 });
        const connectPromise = provider.connect();

        await expect(connectPromise).rejects.toThrow(/Timed out after 30ms waiting for Blood Browser CDP endpoint/);
        expect(child.kill).toHaveBeenCalledWith('SIGTERM');
    });

    it('is a no-op in release() if the process has already exited', async () => {
        const child = createFakeChild();
        child.exitCode = 0;

        const provider = new BloodBrowserProvider();
        await provider.release({
            process: child as any,
            pid: child.pid,
            url: 'ws://127.0.0.1:9222/devtools/browser/x',
        });
        expect(child.kill).not.toHaveBeenCalled();
    });

    it('integrates with RemotePlaywrightPlugin and releases on browser disconnect', async () => {
        const child = createFakeChild();
        spawnMock.mockReturnValue(child);

        const listeners: Record<string, (() => void)[]> = {};
        const mockBrowser = {
            on: vi.fn((event: string, cb: () => void) => (listeners[event] ??= []).push(cb)),
            off: vi.fn(),
            once: vi.fn(),
            close: vi.fn().mockResolvedValue(undefined),
        };
        const mockPlaywright = {
            connectOverCDP: vi.fn().mockResolvedValue(mockBrowser),
            connect: vi.fn(),
            launch: vi.fn(),
            name: vi.fn(() => 'chromium'),
        };

        const provider = new BloodBrowserProvider({ executablePath: '/bin/blood-browser' });
        const plugin = new RemotePlaywrightPlugin(mockPlaywright as any, { endpoint: provider });

        const launchPromise = plugin.launch();
        child.stderr.write('DevTools listening on ws://127.0.0.1:38888/devtools/browser/pw-1\n');

        await launchPromise;
        expect(mockPlaywright.connectOverCDP).toHaveBeenCalledWith('ws://127.0.0.1:38888/devtools/browser/pw-1', {});

        listeners.disconnected?.forEach((cb) => cb());
        await new Promise((r) => setTimeout(r, 10));
        expect(child.kill).toHaveBeenCalledWith('SIGTERM');
    });

    it('integrates with RemotePuppeteerPlugin over CDP WebSocket', async () => {
        const child = createFakeChild();
        spawnMock.mockReturnValue(child);

        const listeners: Record<string, (() => void)[]> = {};
        const mockBrowser = {
            on: vi.fn((event: string, cb: () => void) => (listeners[event] ??= []).push(cb)),
            off: vi.fn(),
            once: vi.fn(),
            close: vi.fn().mockResolvedValue(undefined),
            version: vi.fn().mockResolvedValue('Chrome/151.0.0.0'),
            newPage: vi.fn(),
        };
        const mockPuppeteer = {
            connect: vi.fn().mockResolvedValue(mockBrowser),
            launch: vi.fn(),
            product: 'chrome',
        };

        const provider = new BloodBrowserProvider({ executablePath: '/bin/blood-browser' });
        const plugin = new RemotePuppeteerPlugin(mockPuppeteer as any, { endpoint: provider });

        const launchPromise = plugin.launch();
        child.stderr.write('DevTools listening on ws://127.0.0.1:39999/devtools/browser/pup-1\n');

        await launchPromise;
        expect(mockPuppeteer.connect).toHaveBeenCalledWith({
            browserWSEndpoint: 'ws://127.0.0.1:39999/devtools/browser/pup-1',
        });

        listeners.disconnected?.forEach((cb) => cb());
        await new Promise((r) => setTimeout(r, 10));
        expect(child.kill).toHaveBeenCalledWith('SIGTERM');
    });
});
