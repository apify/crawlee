import { randomUUID } from 'node:crypto';
import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

import { AsyncQueue } from '@sapphire/async-queue';
import { ensureDir } from 'fs-extra';

import { lockAndCallback, lockAndWrite } from '../../background-handler/fs-utils';
import type { InternalRequest } from '../../resource-clients/request-queue';
import type { StorageImplementation } from '../common';
import type { CreateStorageImplementationOptions } from '.';

export class RequestQueueFileSystemEntry implements Omit<StorageImplementation<InternalRequest>, 'get'> {
    private filePath: string;
    private fsQueue = new AsyncQueue();
    private data?: InternalRequest;
    private directoryExists = false;

    /**
     * A "sweep" timeout that is created/refreshed whenever this entry is accessed/updated.
     * It exists to ensure that the entry is not kept in memory indefinitely, by sweeping it after 60 seconds of inactivity (in order to keep memory usage low)
     */
    private sweepTimeout?: NodeJS.Timeout;

    public orderNo?: number | null;

    constructor(options: CreateStorageImplementationOptions) {
        this.filePath = resolve(options.storeDirectory, `${options.requestId}.json`);
    }

    async get(force = false): Promise<InternalRequest | undefined> {
        await this.fsQueue.wait();
        this.setOrRefreshSweepTimeout();

        if (this.data && !force) {
            this.fsQueue.shift();
            return this.data;
        }

        try {
            return await lockAndCallback(this.filePath, async () => {
                try {
                    const req: InternalRequest = JSON.parse(await readFile(this.filePath, 'utf-8'));
                    this.data = req;

                    this.orderNo = req.orderNo;

                    return req;
                } catch (err) {
                    if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
                        this.data = undefined;
                        this.orderNo = undefined;
                        return undefined;
                    }
                    throw err;
                }
            });
        } catch (err) {
            if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
                this.data = undefined;
                this.orderNo = undefined;
                return undefined;
            }
            throw err;
        } finally {
            this.fsQueue.shift();
        }
    }

    async update(data: InternalRequest) {
        await this.fsQueue.wait();
        this.data = data;

        try {
            if (!this.directoryExists) {
                await ensureDir(dirname(this.filePath));
                this.directoryExists = true;
            }

            await lockAndWrite(this.filePath, data);

            this.orderNo = data.orderNo;
        } finally {
            this.setOrRefreshSweepTimeout();
            this.fsQueue.shift();
        }
    }

    async updateConditionally(
        updater: (data: InternalRequest) => InternalRequest | null,
    ): Promise<InternalRequest | null | undefined> {
        await this.fsQueue.wait();
        this.setOrRefreshSweepTimeout();

        try {
            if (!this.directoryExists) {
                await ensureDir(dirname(this.filePath));
                this.directoryExists = true;
            }

            return await lockAndCallback(this.filePath, async () => {
                let raw: string;
                try {
                    raw = await readFile(this.filePath, 'utf-8');
                } catch (err) {
                    if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
                        this.data = undefined;
                        this.orderNo = undefined;
                        return undefined;
                    }
                    throw err;
                }

                const current: InternalRequest = JSON.parse(raw);
                this.data = current;
                this.orderNo = current.orderNo;

                const updated = updater(current);
                if (!updated) {
                    return null;
                }

                const tmpPath = `${this.filePath}.${randomUUID()}.tmp`;
                try {
                    await writeFile(tmpPath, JSON.stringify(updated, null, '\t'));
                    await rename(tmpPath, this.filePath);
                } catch (err) {
                    await rm(tmpPath, { force: true }).catch(() => {});
                    throw err;
                }

                this.data = updated;
                this.orderNo = updated.orderNo;

                return updated;
            });
        } catch (err) {
            if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
                this.data = undefined;
                this.orderNo = undefined;
                return undefined;
            }
            throw err;
        } finally {
            this.setOrRefreshSweepTimeout();
            this.fsQueue.shift();
        }
    }

    async delete() {
        await this.fsQueue.wait();
        try {
            if (this.sweepTimeout) {
                clearTimeout(this.sweepTimeout);
                this.sweepTimeout = undefined;
            }
            this.data = undefined;
            this.orderNo = undefined;
            await rm(this.filePath, { force: true });
        } finally {
            this.fsQueue.shift();
        }
    }

    private setOrRefreshSweepTimeout() {
        if (this.sweepTimeout) {
            this.sweepTimeout.refresh();
        } else {
            this.sweepTimeout = setTimeout(() => {
                this.sweepTimeout = undefined;
                this.data = undefined;
                if (this.orderNo !== null) {
                    this.orderNo = undefined;
                }
            }, 60_000).unref();
        }
    }
}
