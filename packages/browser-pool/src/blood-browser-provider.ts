import { type ChildProcess, spawn } from 'node:child_process';

import { RemoteBrowserProvider } from './remote-browser-provider.js';

const DEVTOOLS_LISTENING_RE = /DevTools listening on (wss?:\/\/\S+)/;
const DEFAULT_EXECUTABLE = 'blood-browser';
const DEFAULT_HOST = '127.0.0.1';
const DEFAULT_PORT = 0;
const DEFAULT_STARTUP_TIMEOUT_MS = 15_000;
const DEFAULT_SHUTDOWN_TIMEOUT_MS = 3_000;
const MAX_OUTPUT_BUFFER_CHARS = 4_096;

/** Context tracked per launched Blood Browser process and passed to {@link BloodBrowserProvider.release}. */
export interface BloodBrowserContext extends Record<string, unknown> {
    /** The spawned `blood-browser serve --cdp` child process. */
    process: ChildProcess;

    /** Process ID of the spawned Blood Browser instance, if available. */
    pid?: number;

    /** Resolved CDP WebSocket URL returned to the browser plugin. */
    url: string;
}

/** Options for {@apilink BloodBrowserProvider}. */
export interface BloodBrowserProviderOptions {
    /**
     * Path to the `blood-browser` binary.
     * Defaults to `process.env.BLOOD_BROWSER_PATH`, then `'blood-browser'` on `PATH`.
     */
    executablePath?: string;

    /**
     * Host or IP address to bind the CDP server to.
     * @default '127.0.0.1'
     */
    host?: string;

    /**
     * Port for the CDP server. Defaults to `0`, which lets the OS pick an available ephemeral port
     * so concurrent browser instances do not collide.
     * @default 0
     */
    port?: number;

    /**
     * Optional authentication token passed via `--token` and appended to the CDP WebSocket URL.
     * Required by Blood Browser when binding to a non-loopback host.
     */
    token?: string;

    /**
     * CDP page memory budget in MiB (`768` to `1536`). Passed via `--page-memory-mb`.
     */
    pageMemoryMb?: number;

    /** Custom User-Agent string passed via `--user-agent`. */
    userAgent?: string;

    /** Skip TLS certificate verification via `--ignore-certificate-errors`. */
    ignoreCertificateErrors?: boolean;

    /** Additional CLI flags appended to `blood-browser serve --cdp`. */
    args?: string[];

    /**
     * Maximum time in milliseconds to wait for Blood Browser to print its CDP WebSocket URL.
     * @default 15000
     */
    startupTimeoutMs?: number;

    /**
     * Maximum number of concurrent Blood Browser instances; see {@apilink RemoteBrowserProvider.maxOpenBrowsers}.
     */
    maxOpenBrowsers?: number;
}

/**
 * A {@apilink RemoteBrowserProvider} that spawns a local [Blood Browser](https://bloodbrowser.context.dev)
 * CDP server (`blood-browser serve --cdp`) per browser instance and terminates it when the browser closes.
 *
 * Works with any Crawlee browser crawler that accepts `remoteBrowser` ({@apilink PlaywrightCrawler},
 * {@apilink PuppeteerCrawler}, {@apilink StagehandCrawler}). Crawlee's proxy URL, if configured, is forwarded
 * to Blood Browser via `--proxy-server`.
 *
 * ```ts
 * import { BloodBrowserProvider } from '@crawlee/browser-pool';
 * import { PlaywrightCrawler } from 'crawlee';
 *
 * const crawler = new PlaywrightCrawler({
 *     remoteBrowser: { endpoint: new BloodBrowserProvider() },
 *     async requestHandler({ page, request }) {
 *         console.log(request.url, await page.title());
 *     },
 * });
 * ```
 */
export class BloodBrowserProvider extends RemoteBrowserProvider<BloodBrowserContext> {
    readonly #executablePath: string;
    readonly #host: string;
    readonly #port: number;
    readonly #token?: string;
    readonly #pageMemoryMb?: number;
    readonly #userAgent?: string;
    readonly #ignoreCertificateErrors: boolean;
    readonly #args: string[];
    readonly #startupTimeoutMs: number;

    constructor(options: BloodBrowserProviderOptions = {}) {
        super();

        if (
            options.port !== undefined &&
            (!Number.isInteger(options.port) || options.port < 0 || options.port > 65_535)
        ) {
            throw new RangeError(
                `BloodBrowserProvider: port must be an integer between 0 and 65535, got ${options.port}.`,
            );
        }

        if (options.pageMemoryMb !== undefined && (options.pageMemoryMb < 768 || options.pageMemoryMb > 1536)) {
            throw new RangeError(
                `BloodBrowserProvider: pageMemoryMb must be between 768 and 1536 MiB, got ${options.pageMemoryMb}.`,
            );
        }

        if (options.startupTimeoutMs !== undefined && options.startupTimeoutMs <= 0) {
            throw new RangeError(
                `BloodBrowserProvider: startupTimeoutMs must be greater than 0, got ${options.startupTimeoutMs}.`,
            );
        }

        this.#executablePath = options.executablePath ?? process.env.BLOOD_BROWSER_PATH ?? DEFAULT_EXECUTABLE;
        this.#host = options.host ?? DEFAULT_HOST;
        this.#port = options.port ?? DEFAULT_PORT;
        this.#token = options.token;
        this.#pageMemoryMb = options.pageMemoryMb;
        this.#userAgent = options.userAgent;
        this.#ignoreCertificateErrors = options.ignoreCertificateErrors ?? false;
        this.#args = options.args ? [...options.args] : [];
        this.#startupTimeoutMs = options.startupTimeoutMs ?? DEFAULT_STARTUP_TIMEOUT_MS;
        this.maxOpenBrowsers = options.maxOpenBrowsers;
    }

    async connect({ proxyUrl }: { proxyUrl?: string } = {}): Promise<{ url: string; context: BloodBrowserContext }> {
        const spawnArgs = this.#buildArgs(proxyUrl);
        const child = spawn(this.#executablePath, spawnArgs, {
            stdio: ['ignore', 'pipe', 'pipe'],
        });

        const rawUrl = await this.#waitForEndpoint(child);
        const url = this.#attachToken(rawUrl);

        return {
            url,
            context: {
                process: child,
                pid: child.pid,
                url,
            },
        };
    }

    override async release(context: BloodBrowserContext): Promise<void> {
        await terminateProcess(context.process);
    }

    #buildArgs(proxyUrl?: string): string[] {
        const args = ['serve', '--cdp', `--host=${this.#host}`, `--port=${this.#port}`];

        if (proxyUrl) {
            args.push(`--proxy-server=${proxyUrl}`);
        }
        if (this.#token) {
            args.push(`--token=${this.#token}`);
        }
        if (this.#pageMemoryMb !== undefined) {
            args.push(`--page-memory-mb=${this.#pageMemoryMb}`);
        }
        if (this.#userAgent) {
            args.push(`--user-agent=${this.#userAgent}`);
        }
        if (this.#ignoreCertificateErrors) {
            args.push('--ignore-certificate-errors');
        }
        if (this.#args.length > 0) {
            args.push(...this.#args);
        }

        return args;
    }

    #attachToken(rawUrl: string): string {
        if (!this.#token) {
            return rawUrl;
        }
        const parsed = new URL(rawUrl);
        if (!parsed.searchParams.has('token')) {
            parsed.searchParams.set('token', this.#token);
        }
        return parsed.toString();
    }

    #waitForEndpoint(child: ChildProcess): Promise<string> {
        return new Promise((resolve, reject) => {
            let settled = false;
            let outputBuffer = '';

            const cleanup = () => {
                clearTimeout(timer);
                child.stdout?.off('data', onData);
                child.stderr?.off('data', onData);
                child.off('error', onError);
                child.off('exit', onExit);
            };

            const finishResolve = (url: string) => {
                if (settled) return;
                settled = true;
                cleanup();
                // Drain stdio pipes after startup so long-lived crawls never block on a full OS pipe buffer.
                child.stdout?.resume();
                child.stderr?.resume();
                resolve(url);
            };

            const finishReject = (error: Error) => {
                if (settled) return;
                settled = true;
                cleanup();
                reject(error);
            };

            const onData = (chunk: Buffer | string) => {
                outputBuffer += chunk.toString();
                if (outputBuffer.length > MAX_OUTPUT_BUFFER_CHARS) {
                    outputBuffer = outputBuffer.slice(-MAX_OUTPUT_BUFFER_CHARS);
                }

                const match = DEVTOOLS_LISTENING_RE.exec(outputBuffer);
                if (match?.[1]) {
                    finishResolve(match[1]);
                }
            };

            const onError = (error: NodeJS.ErrnoException) => {
                if (error.code === 'ENOENT') {
                    finishReject(
                        new Error(
                            `Blood Browser executable not found at "${this.#executablePath}". ` +
                                'Install it via `npm i @context-dot-dev/blood-browser` or https://bloodbrowser.context.dev, ' +
                                'or set `executablePath` / `BLOOD_BROWSER_PATH`.',
                        ),
                    );
                    return;
                }
                finishReject(error);
            };

            const onExit = (code: number | null, signal: NodeJS.Signals | null) => {
                const details = outputBuffer.trim();
                const status = signal ? `signal ${signal}` : `exit code ${code}`;
                finishReject(
                    new Error(
                        `Blood Browser exited before exposing a CDP endpoint (${status})${details ? `: ${details}` : '.'}`,
                    ),
                );
            };

            const timer = setTimeout(() => {
                void terminateProcess(child);
                const details = outputBuffer.trim();
                finishReject(
                    new Error(
                        `Timed out after ${this.#startupTimeoutMs}ms waiting for Blood Browser CDP endpoint${details ? `: ${details}` : '.'}`,
                    ),
                );
            }, this.#startupTimeoutMs);
            timer.unref();

            child.stdout?.on('data', onData);
            child.stderr?.on('data', onData);
            child.on('error', onError);
            child.on('exit', onExit);
        });
    }
}

function terminateProcess(child: ChildProcess): Promise<void> {
    if (child.exitCode !== null || child.signalCode !== null) {
        return Promise.resolve();
    }

    return new Promise((resolve) => {
        let done = false;

        const finish = () => {
            if (done) return;
            done = true;
            clearTimeout(killTimer);
            child.off('exit', finish);
            child.off('error', finish);
            resolve();
        };

        const killTimer = setTimeout(() => {
            try {
                child.kill('SIGKILL');
            } catch {
                // Process already exited.
            }
            finish();
        }, DEFAULT_SHUTDOWN_TIMEOUT_MS);
        killTimer.unref();

        child.once('exit', finish);
        child.once('error', finish);

        try {
            child.kill('SIGTERM');
        } catch {
            finish();
        }
    });
}
