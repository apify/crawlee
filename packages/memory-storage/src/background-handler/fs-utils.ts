import { writeFile } from 'node:fs';
import { writeFile as writeFileP } from 'node:fs/promises';
import { resolve } from 'node:path';
import { setTimeout } from 'node:timers/promises';

import { ensureDir } from 'fs-extra';
import { lock } from 'proper-lockfile';

import log from '@apify/log';

import type { BackgroundHandlerReceivedMessage, BackgroundHandlerUpdateMetadataMessage } from '../utils';

const backgroundHandlerLog = log.child({ prefix: 'MemoryStorageBackgroundHandler' });

export async function handleMessage(message: BackgroundHandlerReceivedMessage) {
    switch (message.action) {
        case 'update-metadata':
            await updateMetadata(message);
            break;
        default:
            // We're keeping this to make eslint happy + in the event we add a new action without adding checks for it
            // we should be aware of them
            backgroundHandlerLog.warning(
                `Unknown background handler message action ${(message as BackgroundHandlerReceivedMessage).action}`,
            );
    }
}

async function updateMetadata(message: BackgroundHandlerUpdateMetadataMessage) {
    // Skip writing the actual metadata file. This is done after ensuring the directory exists so we have the directory present
    if (!message.writeMetadata) {
        return;
    }

    // Ensure the directory for the entity exists
    const dir = message.entityDirectory;
    await ensureDir(dir);

    // Write the metadata to the file
    const filePath = resolve(dir, '__metadata__.json');
    await writeFileP(filePath, JSON.stringify(message.data, null, '\t'));
}

export async function lockAndWrite(
    filePath: string,
    data: unknown,
    stringify = true,
    retry = 10,
    timeout = 10,
): Promise<void> {
    await lockAndCallback(
        filePath,
        async () => {
            await new Promise<void>((pResolve, reject) => {
                writeFile(filePath, stringify ? JSON.stringify(data, null, '\t') : (data as Buffer), (err) => {
                    if (err) {
                        reject(err);
                    } else {
                        pResolve();
                    }
                });
            });
        },
        retry,
        timeout,
    );
}

const RETRYABLE_LOCK_SYSCALLS = new Set(['stat', 'mkdir', 'rmdir']);

function isRetryableLockError(error: unknown): boolean {
    if (!error || typeof error !== 'object') {
        return false;
    }

    const { code, syscall } = error as NodeJS.ErrnoException;
    if (code === 'ELOCKED') {
        return true;
    }

    // On Windows, NTFS can return EPERM/EBUSY when stat/mkdir/rmdir races with
    // lock directory removal or an external file scanner (e.g. antivirus or Explorer).
    return (code === 'EPERM' || code === 'EBUSY') && syscall !== undefined && RETRYABLE_LOCK_SYSCALLS.has(syscall);
}

async function acquireLock(filePath: string, retry: number, timeout: number): Promise<() => Promise<void>> {
    try {
        return await lock(filePath, { realpath: false });
    } catch (e) {
        if (isRetryableLockError(e) && retry > 0) {
            await setTimeout(timeout);
            return acquireLock(filePath, retry - 1, timeout * 2);
        }

        throw e;
    }
}

export async function lockAndCallback<Callback extends () => Promise<any>>(
    filePath: string,
    callback: Callback,
    retry = 10,
    timeout = 10,
): Promise<Awaited<ReturnType<Callback>>> {
    const release = await acquireLock(filePath, retry, timeout);
    try {
        return await callback();
    } finally {
        await release();
    }
}
