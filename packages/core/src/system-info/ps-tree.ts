import type { ChildProcess } from 'node:child_process';
import { spawn } from 'node:child_process';
import * as readline from 'node:readline';

export interface ProcessInfo {
    PPID: string;
    PID: string;
    STAT: string | null;
    RSS: number;
    COMMAND: string;
}

// Type of only the string keys in ProcessInfo.
type ProcessInfoStringKeys = {
    [K in keyof ProcessInfo]: ProcessInfo[K] extends string | null ? K : never;
}[keyof ProcessInfo];

/**
 * Returns a promise that resolves with an array of ProcessInfo objects representing
 * the children of the given PID.
 *
 * @param pid - The PID (number or string) for which to list child processes.
 * @param includeRoot - Optional flag. When true, include the process with the given PID if found.
 *                      Defaults to false.
 * @internal
 */
export async function psTree(pid: number | string, includeRoot = false): Promise<ProcessInfo[]> {
    return new Promise((resolve, reject) => {
        if (typeof pid === 'number') {
            pid = pid.toString();
        }

        let processLister: ChildProcess;
        if (process.platform === 'win32') {
            processLister = spawn('powershell', [
                '-NoProfile',
                '-Command',
                'Get-CimInstance Win32_Process | Format-Table ProcessId,ParentProcessId,WorkingSetSize,Name',
            ]);
        } else {
            processLister = spawn('ps', ['-A', '-o', 'ppid,pid,stat,rss,comm']);
        }

        processLister.on('error', reject);

        if (!processLister.stdout) {
            reject(new Error('Child process stdout is null'));
            return;
        }

        // Create a readline interface to process stdout line-by-line.
        const rl = readline.createInterface({
            input: processLister.stdout,
        });

        const rows: ProcessInfo[] = [];
        let headers: string[] | null = null;

        rl.on('line', (line: string) => {
            const trimmed = line.trim();
            if (trimmed === '') {
                return; // Skip empty lines.
            }

            // When headers have been set, skip a dashed separator line.
            const fields = trimmed.split(/\s+/);
            if (headers !== null && fields.every((field) => /^-+$/.test(field))) {
                return;
            }

            // The first nonempty line is assumed to be the header row.
            if (!headers) {
                headers = fields.map(normalizeHeader);
                return;
            }

            // Copy the fields into an array to process.
            const columns = fields.slice();

            // Build the process row object.
            const row: Partial<ProcessInfo> = {};
            const hdrs = headers.slice();
            // For all headers except the last one, assign one column per header.
            // The last header gets all remaining columns joined (in case the command name contains spaces).
            for (const [index, header] of hdrs.entries()) {
                let value: string;
                if (index === hdrs.length - 1) {
                    value = columns.join(' ');
                } else {
                    value = columns.shift()!;
                }

                if (header === 'RSS') {
                    row[header] = Number.parseInt(value, 10);
                    if (process.platform !== 'win32') {
                        // On Unix like systems, convert RSS (in KB) to bytes.
                        row[header] *= 1024;
                    }
                } else {
                    row[header as ProcessInfoStringKeys] = value;
                }
            }

            // On Windows, add STAT with a null value for compatibility.
            if (process.platform === 'win32') {
                row.STAT = null;
            }

            rows.push(row as ProcessInfo);
        });

        rl.on('close', () => {
            const rootPid = pid.toString();
            const childPids = new Map<string, string[]>();
            // Skip the 'ps' or 'powershell' commands used by psTree to query the processes
            const processes = rows.filter((proc) => proc.COMMAND !== 'ps' && proc.COMMAND !== 'powershell.exe');

            for (const { PPID, PID } of processes) {
                if (!childPids.has(PPID)) childPids.set(PPID, []);
                childPids.get(PPID)!.push(PID);
            }

            // Walk down from the root rather than rely on the order of the rows. They are usually sorted by PID,
            // so once the PIDs wrap around, a process can be listed before its parent.
            const tree = new Set([rootPid]);
            for (const parentPid of tree) {
                childPids.get(parentPid)?.forEach((childPid) => tree.add(childPid));
            }

            resolve(processes.filter((proc) => tree.has(proc.PID) && (includeRoot || proc.PID !== rootPid)));
        });

        // Also listen for errors on the stdout stream.
        processLister.stdout.on('error', reject);
    });
}

/**
 * Normalizes the header names so that the rest of the code can work uniformly.
 *
 * On non‑Windows systems, we only adjust "COMM" to "COMMAND" (e.g. on macOS).
 * On Windows, the headers from Get-CimInstance + Format-Table are:
 *
 *    ProcessId, ParentProcessId, WorkingSetSize, Name
 *
 * which are mapped to:
 *
 *    PID, PPID, RSS, COMMAND
 */
function normalizeHeader(str: string): string {
    if (process.platform !== 'win32') {
        // macOS may output "COMM" instead of "COMMAND"
        if (str === 'COMM') return 'COMMAND';
        return str;
    }

    switch (str) {
        case 'Name':
            return 'COMMAND';
        case 'ParentProcessId':
            return 'PPID';
        case 'ProcessId':
            return 'PID';
        case 'Status':
            return 'STAT';
        case 'WorkingSetSize':
            return 'RSS';
        default:
            throw new Error(`Unknown process listing header: ${str}`);
    }
}
