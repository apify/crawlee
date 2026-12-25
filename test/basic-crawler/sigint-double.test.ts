import { spawn } from 'node:child_process';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

const projectRoot = join(import.meta.dirname, '../..');
const child = join(projectRoot, 'test/basic-crawler/fixtures/sigint-double-child.cjs');

// On Windows a delivered SIGINT terminates the target process unconditionally,
// so the scenario can only be exercised on POSIX (Linux CI).
describe.skipIf(process.platform === 'win32')('SIGINT handling under npm-style double delivery (#4662)', () => {
    it('survives two SIGINTs ~5ms apart and stays paused', { timeout: 60_000 }, async () => {
        const proc = spawn(process.execPath, [child], {
            cwd: projectRoot,
            env: { ...process.env, SELF_SIGINT: '0' },
            stdio: ['pipe', 'pipe', 'pipe'],
        });

        const stdout: string[] = [];
        proc.stdout!.on('data', (chunk: Buffer) => stdout.push(chunk.toString()));

        // The handler is registered inside run(); the child announces the
        // registration on stderr once the crawler is running.
        await new Promise<void>((resolve, reject) => {
            proc.stderr!.on('data', function wait(chunk: Buffer) {
                if (chunk.toString().includes('SIGINT-HANDLER-REGISTERED')) {
                    proc.stderr!.off('data', wait);
                    resolve();
                }
            });
            proc.once('exit', () => reject(new Error('child exited before the SIGINT handler was registered')));
        });

        // `npm start` forwards the terminal's SIGINT to the child ~2ms after
        // the group signal, so one keypress arrives as two signals.
        proc.kill('SIGINT');
        await new Promise((r) => setTimeout(r, 5));
        proc.kill('SIGINT');

        // The pause path gets a moment to print. The child must stay alive:
        // before the fix the second (forwarded) copy fell through to the
        // default terminate behavior once the `once` listener had run.
        await new Promise((r) => setTimeout(r, 3_000));
        expect(proc.exitCode).toBeNull();
        expect(proc.signalCode).toBeNull();

        const output = stdout.join('');
        expect(output).toContain('Pausing... Press CTRL+C again to force exit');
        expect(output.split('Pausing... Press CTRL+C again to force exit').length - 1).toBe(1);

        if (proc.exitCode === null && proc.signalCode === null) proc.kill('SIGKILL');
    });
});
