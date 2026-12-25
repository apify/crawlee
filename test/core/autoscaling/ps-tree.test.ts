import type { ChildProcess } from 'node:child_process';
import { exec, spawn } from 'node:child_process';
import { EventEmitter } from 'node:events';
import path from 'node:path';
import { Readable } from 'node:stream';

import { psTree } from '../../../packages/core/src/system-info/ps-tree.js';

vitest.mock('node:child_process', async (importActual) => {
    const actual = await importActual<typeof import('node:child_process')>();
    return { ...actual, spawn: vitest.fn(actual.spawn) };
});

const scripts = {
    parent: path.join(import.meta.dirname, 'fixtures', 'parent.js'),
    child: path.join(import.meta.dirname, 'fixtures', 'child.js'),
};

// Helper to poll for a condition on process tree
async function waitForCondition(
    pid: number,
    condition: (children: any[]) => boolean,
    maxWaitMs = 3000,
): Promise<any[]> {
    const startTime = Date.now();
    while (Date.now() - startTime < maxWaitMs) {
        const children = await psTree(pid);
        if (condition(children)) {
            return children;
        }
        await new Promise((resolve) => setTimeout(resolve, 100));
    }
    return psTree(pid); // Final attempt
}

describe('psTree()', () => {
    test('Spawn a Parent process which has Ten Child Processes', async () => {
        const parent = exec(`node ${scripts.parent}`);

        // Poll until child processes are detected
        const children = await waitForCondition(parent.pid!, (c) => c.length > 0);

        expect(children.length).toBeGreaterThan(0);

        // Poll until processes terminate
        await waitForCondition(parent.pid!, (c) => c.length === 0, 10000);

        const postKillChildren = await psTree(parent.pid!);

        expect(postKillChildren.length).toEqual(0);
    });

    test('Includes itself if includeRoot is true', async () => {
        const parent = exec(`node ${scripts.parent}`);

        // Poll until processes are detected (parent + at least one child)
        await waitForCondition(parent.pid!, (c) => c.length > 1, 3000);

        // Get processes with includeRoot after waiting
        const processesWithRoot = await psTree(parent.pid!, true);
        const parentProcess = processesWithRoot.find((process) => Number.parseInt(process.PID, 10) === parent.pid!);

        expect(parentProcess).toBeDefined();

        // Poll until processes terminate
        await waitForCondition(parent.pid!, (c) => c.length === 0, 10000);

        const postKillChildren = await psTree(parent.pid!);

        expect(postKillChildren.length).toEqual(0);
    });

    if (process.platform !== 'win32') {
        test('finds processes listed before their parent', async () => {
            // The PIDs wrapped around after the browser (32767) started, so its children have lower ones.
            const output = [
                ' PPID   PID STAT   RSS COMMAND',
                '    0     1 Ss     100 init',
                '  302   301 S      400 chrome renderer',
                '32767   302 S      300 chrome zygote',
                '    1   303 S      900 unrelated',
                '    1 32766 Sl     100 node',
                '32766 32767 Sl     200 chrome',
            ].join('\n');
            const processLister = Object.assign(new EventEmitter(), { stdout: Readable.from([output]) });
            vitest.mocked(spawn).mockReturnValueOnce(processLister as ChildProcess);

            const processes = await psTree(32766, true);

            expect(processes.map(({ PID }) => PID)).toEqual(['301', '302', '32766', '32767']);
        });
    }
});
