import { randomUUID } from 'node:crypto';
import { rm } from 'node:fs/promises';

import type * as storage from '@crawlee/types';
import { AsyncQueue } from '@sapphire/async-queue';
import { s } from '@sapphire/shapeshift';
import { move } from 'fs-extra';

import { scheduleBackgroundTask } from '../background-handler';
import { findRequestQueueByPossibleId } from '../cache-helpers';
import { StorageTypes } from '../consts';
import { createRequestQueueStorageImplementation } from '../fs/request-queue';
import type { RequestQueueFileSystemEntry } from '../fs/request-queue/fs';
import type { RequestQueueMemoryEntry } from '../fs/request-queue/memory';
import type { MemoryStorage } from '../index';
import { purgeNullsFromObject, resolveWithinDirectory, uniqueKeyToRequestId } from '../utils';
import { BaseClient } from './common/base-client';

const requestShape = s.object({
    id: s.string,
    url: s.string.url({ allowedProtocols: ['http:', 'https:'] }),
    uniqueKey: s.string,
    method: s.string.optional,
    retryCount: s.number.int.optional,
    handledAt: s.union(s.string, s.date.valid).optional,
}).passthrough;

const requestShapeWithoutId = requestShape.omit(['id']);

const batchRequestShapeWithoutId = requestShapeWithoutId.array;

const requestOptionsShape = s.object({
    forefront: s.boolean.optional,
});

export interface RequestQueueClientOptions {
    name?: string;
    id?: string;
    baseStorageDirectory: string;
    client: MemoryStorage;
    clientKey?: string;
}

export interface InternalRequest {
    id: string;
    orderNo: number | null;
    url: string;
    uniqueKey: string;
    method: Exclude<storage.RequestOptions['method'], undefined>;
    retryCount: number;
    json: string;
    lockedBy?: string;
}

export class RequestQueueClient extends BaseClient implements storage.RequestQueueClient {
    name?: string;
    createdAt = new Date();
    accessedAt = new Date();
    modifiedAt = new Date();
    handledRequestCount = 0;
    pendingRequestCount = 0;
    requestQueueDirectory: string;
    private readonly mutex = new AsyncQueue();
    private forefrontRequestIds: string[] = [];

    private readonly requests = new Map<string, RequestQueueFileSystemEntry | RequestQueueMemoryEntry>();
    private readonly client: MemoryStorage;
    private readonly clientKey?: string;

    constructor(options: RequestQueueClientOptions) {
        super(options.id ?? randomUUID());
        this.name = options.name;
        this.requestQueueDirectory = resolveWithinDirectory(options.baseStorageDirectory, this.name ?? this.id);
        this.client = options.client;
        this.clientKey = options.clientKey;
    }

    private async getQueue(): Promise<RequestQueueClient> {
        const existingQueueById = await findRequestQueueByPossibleId(this.client, this.name ?? this.id);

        if (!existingQueueById) {
            this.throwOnNonExisting(StorageTypes.RequestQueue);
        }

        existingQueueById.updateTimestamps(false);

        return existingQueueById;
    }

    async get(): Promise<storage.RequestQueueInfo | undefined> {
        const found = await findRequestQueueByPossibleId(this.client, this.name ?? this.id);

        if (found) {
            found.updateTimestamps(false);
            return found.toRequestQueueInfo();
        }

        return undefined;
    }

    async update(newFields: { name?: string | undefined }): Promise<storage.RequestQueueInfo | undefined> {
        // The validation is intentionally loose to prevent issues
        // when swapping to a remote queue in production.
        const parsed = s
            .object({
                name: s.string.lengthGreaterThan(0).optional,
            })
            .passthrough.parse(newFields);

        const existingQueueById = await findRequestQueueByPossibleId(this.client, this.name ?? this.id);

        if (!existingQueueById) {
            this.throwOnNonExisting(StorageTypes.RequestQueue);
        }

        // Skip if no changes
        if (!parsed.name) {
            return existingQueueById.toRequestQueueInfo();
        }

        // Check that name is not in use already
        const existingQueueByName = this.client.requestQueuesHandled.find(
            (queue) => queue.name?.toLowerCase() === parsed.name!.toLowerCase(),
        );

        if (existingQueueByName) {
            this.throwOnDuplicateEntry(StorageTypes.RequestQueue, 'name', parsed.name);
        }

        existingQueueById.name = parsed.name;

        const previousDir = existingQueueById.requestQueueDirectory;

        existingQueueById.requestQueueDirectory = resolveWithinDirectory(
            this.client.requestQueuesDirectory,
            parsed.name ?? existingQueueById.name ?? existingQueueById.id,
        );

        await move(previousDir, existingQueueById.requestQueueDirectory, { overwrite: true });

        // Update timestamps
        existingQueueById.updateTimestamps(true);

        return existingQueueById.toRequestQueueInfo();
    }

    async delete(): Promise<void> {
        const storeIndex = this.client.requestQueuesHandled.findIndex((queue) => queue.id === this.id);

        if (storeIndex !== -1) {
            const [oldClient] = this.client.requestQueuesHandled.splice(storeIndex, 1);
            oldClient.pendingRequestCount = 0;
            oldClient.requests.clear();

            await rm(oldClient.requestQueueDirectory, { recursive: true, force: true });
        }
    }

    private *requestKeyIterator(rqClient: RequestQueueClient): IterableIterator<string> {
        for (let i = rqClient.forefrontRequestIds.length - 1; i >= 0; i--) {
            yield rqClient.forefrontRequestIds[i];
        }

        for (const key of rqClient.requests.keys()) {
            yield key;
        }
    }

    async listHead(options: storage.ListOptions = {}): Promise<storage.QueueHead> {
        const { limit } = s
            .object({
                limit: s.number.optional.default(100),
            })
            .parse(options);

        const existingQueueById = await findRequestQueueByPossibleId(this.client, this.name ?? this.id);

        if (!existingQueueById) {
            this.throwOnNonExisting(StorageTypes.RequestQueue);
        }

        existingQueueById.updateTimestamps(false);

        const items = [];

        await existingQueueById.mutex.wait();

        try {
            // Tracks processed request IDs to avoid duplicates when a request is in both `forefrontRequestIds` and `requests`.
            const seenRequestIds = new Set<string>();
            // Tracks handled request IDs from `forefrontRequestIds` to be removed.
            const handledForefrontIds = new Set<string>();

            for (const requestId of this.requestKeyIterator(existingQueueById)) {
                if (items.length === limit) {
                    break;
                }

                if (seenRequestIds.has(requestId)) {
                    continue;
                }

                seenRequestIds.add(requestId);

                const storageEntry = existingQueueById.requests.get(requestId);
                if (!storageEntry) {
                    handledForefrontIds.add(requestId);
                    continue;
                }

                const cachedOrderNoBeforeRead = storageEntry.orderNo;
                let { orderNo } = storageEntry;
                let loadedEntry: InternalRequest | undefined;
                if (typeof orderNo === 'undefined') {
                    loadedEntry = await storageEntry.get();
                    if (!loadedEntry) {
                        this._evictMissingEntryUnlocked(existingQueueById, requestId, cachedOrderNoBeforeRead, false);
                        handledForefrontIds.add(requestId);
                        continue;
                    }
                    orderNo = loadedEntry.orderNo;
                }

                if (orderNo) {
                    const entry = loadedEntry ?? (await storageEntry.get());
                    if (entry) {
                        items.push(entry);
                    } else {
                        this._evictMissingEntryUnlocked(existingQueueById, requestId, cachedOrderNoBeforeRead, false);
                        handledForefrontIds.add(requestId);
                    }
                } else if (existingQueueById.forefrontRequestIds.includes(requestId)) {
                    handledForefrontIds.add(requestId);
                }
            }

            existingQueueById.forefrontRequestIds = existingQueueById.forefrontRequestIds.filter(
                (id) => !handledForefrontIds.has(id),
            );
        } finally {
            existingQueueById.mutex.shift();
        }

        return {
            limit,
            hadMultipleClients: false,
            queueModifiedAt: existingQueueById.modifiedAt,
            items: items.sort((a, b) => a.orderNo! - b.orderNo!).map(({ json }) => this._jsonToRequest(json)!),
        };
    }

    async listAndLockHead(options: storage.ListAndLockOptions): Promise<storage.ListAndLockHeadResult> {
        const { limit, lockSecs } = s
            .object({
                limit: s.number.lessThanOrEqual(25).optional.default(25),
                lockSecs: s.number,
            })
            .parse(options);

        const queue = await this.getQueue();

        const start = Date.now();
        const isLocked = (request: InternalRequest) =>
            !request.orderNo || request.orderNo > start || request.orderNo < -start;

        const items = [];

        await queue.mutex.wait();

        try {
            // Tracks processed request IDs to avoid duplicates (when a request is in both `forefrontRequestIds` and `requests`).
            const seenRequestIds = new Set<string>();
            // Tracks handled request IDs from `forefrontRequestIds` (to be all removed at once).
            const handledForefrontIds = new Set<string>();

            for (const requestId of this.requestKeyIterator(queue)) {
                if (items.length === limit) {
                    break;
                }

                if (seenRequestIds.has(requestId)) {
                    continue;
                }

                seenRequestIds.add(requestId);

                const storageEntry = queue.requests.get(requestId);
                if (!storageEntry) {
                    handledForefrontIds.add(requestId);
                    continue;
                }

                // This is set to null when the request has been handled, so we don't need to re-fetch from fs
                if (storageEntry.orderNo === null) {
                    if (queue.forefrontRequestIds.includes(requestId)) {
                        handledForefrontIds.add(requestId);
                    }
                    continue;
                }

                const cachedOrderNoBeforeRead = storageEntry.orderNo;

                // Always fetch and lock atomically from fs/memory so another worker cannot double-lock the entry
                const updated = await storageEntry.updateConditionally((request) => {
                    if (isLocked(request)) {
                        return null;
                    }

                    return {
                        ...request,
                        orderNo: (start + lockSecs * 1000) * (request.orderNo! > 0 ? 1 : -1),
                        lockedBy: this.clientKey,
                    };
                });

                if (updated === undefined) {
                    this._evictMissingEntryUnlocked(queue, requestId, cachedOrderNoBeforeRead, false);
                    handledForefrontIds.add(requestId);
                    continue;
                }

                if (!updated) {
                    if (storageEntry.orderNo === null && queue.forefrontRequestIds.includes(requestId)) {
                        handledForefrontIds.add(requestId);
                    }
                    continue;
                }

                items.push(updated);
            }

            queue.forefrontRequestIds = queue.forefrontRequestIds.filter((id) => !handledForefrontIds.has(id));

            return {
                limit,
                lockSecs,
                hadMultipleClients: false,
                queueModifiedAt: queue.modifiedAt,
                items: items.map(({ json }) => this._jsonToRequest(json)!),
            };
        } finally {
            queue.mutex.shift();
        }
    }

    async prolongRequestLock(
        id: string,
        options: storage.ProlongRequestLockOptions,
    ): Promise<storage.ProlongRequestLockResult> {
        s.string.parse(id);
        const { lockSecs, forefront } = s
            .object({
                lockSecs: s.number,
                forefront: s.boolean.optional.default(false),
            })
            .parse(options);

        const queue = await this.getQueue();
        await queue.mutex.wait();

        try {
            const request = queue.requests.get(id);
            if (!request) {
                throw new Error(`Request with ID ${id} not found in queue ${queue.name ?? queue.id}`);
            }

            const cachedOrderNoBeforeRead = request.orderNo;
            let unlockTimestamp = 0;

            const updated = await request.updateConditionally((internalRequest) => {
                if (!internalRequest.orderNo) {
                    throw new Error(
                        `Request with ID ${id} has already been handled in queue ${queue.name ?? queue.id}`,
                    );
                }

                const now = Date.now();
                if (Math.abs(internalRequest.orderNo) <= now) {
                    throw new Error(`Request with ID ${id} is not locked in queue ${queue.name ?? queue.id}`);
                }

                if (internalRequest.lockedBy !== this.clientKey) {
                    throw new Error(
                        `Request with ID ${id} is locked by another client in queue ${queue.name ?? queue.id}`,
                    );
                }

                unlockTimestamp = Math.min(Math.abs(internalRequest.orderNo) + lockSecs * 1000, now + lockSecs * 2000);

                return {
                    ...internalRequest,
                    orderNo: forefront || internalRequest.orderNo < 0 ? -unlockTimestamp : unlockTimestamp,
                };
            });

            if (updated === undefined) {
                this._evictMissingEntryUnlocked(queue, id, cachedOrderNoBeforeRead);
                throw new Error(`Request with ID ${id} not found in queue ${queue.name ?? queue.id}`);
            }

            if (forefront) {
                queue.forefrontRequestIds = queue.forefrontRequestIds.filter((itemId) => itemId !== id);
                queue.forefrontRequestIds.push(id);
                queue.updateTimestamps(true);
            }

            return {
                lockExpiresAt: new Date(unlockTimestamp),
            };
        } finally {
            queue.mutex.shift();
        }
    }

    async deleteRequestLock(id: string, options: storage.DeleteRequestLockOptions = {}): Promise<void> {
        s.string.parse(id);
        const { forefront } = s
            .object({
                forefront: s.boolean.optional.default(false),
            })
            .parse(options);

        const queue = await this.getQueue();
        await queue.mutex.wait();

        try {
            const request = queue.requests.get(id);
            if (!request) {
                throw new Error(`Request with ID ${id} not found in queue ${queue.name ?? queue.id}`);
            }

            const cachedOrderNoBeforeRead = request.orderNo;

            const updated = await request.updateConditionally((internalRequest) => {
                const start = Date.now();

                // If there is no `orderNo` -> request was marked as handled
                const isLocked = internalRequest.orderNo && Math.abs(internalRequest.orderNo) > start;
                if (!isLocked) {
                    throw new Error(`Request with ID ${id} is not locked in queue ${queue.name ?? queue.id}`);
                }

                if (internalRequest.lockedBy !== this.clientKey) {
                    throw new Error(
                        `Request with ID ${id} is locked by another client in queue ${queue.name ?? queue.id}`,
                    );
                }

                return {
                    ...internalRequest,
                    orderNo: forefront ? -start : start,
                    lockedBy: undefined,
                };
            });

            if (updated === undefined) {
                this._evictMissingEntryUnlocked(queue, id, cachedOrderNoBeforeRead);
                throw new Error(`Request with ID ${id} not found in queue ${queue.name ?? queue.id}`);
            }

            if (forefront) {
                queue.forefrontRequestIds = queue.forefrontRequestIds.filter((itemId) => itemId !== id);
                queue.forefrontRequestIds.push(id);
                queue.updateTimestamps(true);
            }
        } finally {
            queue.mutex.shift();
        }
    }

    private _evictMissingEntryUnlocked(
        queue: RequestQueueClient,
        requestId: string,
        cachedOrderNoBeforeRead: number | null | undefined,
        filterForefront = true,
    ): void {
        if (!queue.requests.delete(requestId)) {
            return;
        }

        if (filterForefront) {
            queue.forefrontRequestIds = queue.forefrontRequestIds.filter((itemId) => itemId !== requestId);
        }

        if (cachedOrderNoBeforeRead === null) {
            queue.handledRequestCount = Math.max(0, queue.handledRequestCount - 1);
        } else {
            queue.pendingRequestCount = Math.max(0, queue.pendingRequestCount - 1);
        }
    }

    private async _insertRequestUnlocked(
        existingQueueById: RequestQueueClient,
        requestModel: InternalRequest,
        forefront?: boolean,
    ): Promise<void> {
        const newEntry = createRequestQueueStorageImplementation({
            persistStorage: existingQueueById.client.persistStorage,
            requestId: requestModel.id,
            storeDirectory: existingQueueById.requestQueueDirectory,
        });

        await newEntry.update(requestModel);

        existingQueueById.requests.set(requestModel.id, newEntry);

        if (requestModel.orderNo) {
            existingQueueById.pendingRequestCount += 1;
        } else {
            existingQueueById.handledRequestCount += 1;
        }

        if (forefront && requestModel.orderNo !== null) {
            existingQueueById.forefrontRequestIds = existingQueueById.forefrontRequestIds.filter(
                (itemId) => itemId !== requestModel.id,
            );
            existingQueueById.forefrontRequestIds.push(requestModel.id);
        }
    }

    async addRequest(
        request: storage.RequestSchema,
        options: storage.RequestOptions = {},
    ): Promise<storage.QueueOperationInfo> {
        requestShapeWithoutId.parse(request);
        requestOptionsShape.parse(options);

        const existingQueueById = await findRequestQueueByPossibleId(this.client, this.name ?? this.id);

        if (!existingQueueById) {
            this.throwOnNonExisting(StorageTypes.RequestQueue);
        }

        const requestModel = this._createInternalRequest(request, options.forefront);

        await existingQueueById.mutex.wait();

        try {
            const existingRequestWithIdEntry = existingQueueById.requests.get(requestModel.id);

            // We already have the request present, so we return information about it
            if (existingRequestWithIdEntry) {
                const cachedOrderNoBeforeRead = existingRequestWithIdEntry.orderNo;
                const existingRequestWithId = await existingRequestWithIdEntry.get(
                    existingQueueById.client.persistStorage,
                );
                if (existingRequestWithId) {
                    existingQueueById.updateTimestamps(false);

                    return {
                        requestId: existingRequestWithId.id,
                        wasAlreadyHandled: existingRequestWithId.orderNo === null,
                        wasAlreadyPresent: true,
                    };
                }

                this._evictMissingEntryUnlocked(existingQueueById, requestModel.id, cachedOrderNoBeforeRead);
            }

            await this._insertRequestUnlocked(existingQueueById, requestModel, options.forefront);
            existingQueueById.updateTimestamps(true);

            return {
                requestId: requestModel.id,
                // We return wasAlreadyHandled: false even though the request may
                // have been added as handled, because that's how API behaves.
                wasAlreadyHandled: false,
                wasAlreadyPresent: false,
            };
        } finally {
            existingQueueById.mutex.shift();
        }
    }

    async batchAddRequests(
        requests: storage.RequestSchema[],
        options: storage.RequestOptions = {},
    ): Promise<storage.BatchAddRequestsResult> {
        batchRequestShapeWithoutId.parse(requests);
        requestOptionsShape.parse(options);

        const existingQueueById = await findRequestQueueByPossibleId(this.client, this.name ?? this.id);

        if (!existingQueueById) {
            this.throwOnNonExisting(StorageTypes.RequestQueue);
        }

        const result: storage.BatchAddRequestsResult = {
            processedRequests: [],
            unprocessedRequests: [],
        };

        await existingQueueById.mutex.wait();

        try {
            for (const model of requests) {
                const requestModel = this._createInternalRequest(model, options.forefront);

                const existingRequestWithIdEntry = existingQueueById.requests.get(requestModel.id);

                if (existingRequestWithIdEntry) {
                    const cachedOrderNoBeforeRead = existingRequestWithIdEntry.orderNo;
                    const existingRequestWithId = await existingRequestWithIdEntry.get(
                        existingQueueById.client.persistStorage,
                    );

                    if (existingRequestWithId) {
                        result.processedRequests.push({
                            requestId: existingRequestWithId.id,
                            uniqueKey: existingRequestWithId.uniqueKey,
                            wasAlreadyHandled: existingRequestWithId.orderNo === null,
                            wasAlreadyPresent: true,
                        });

                        continue;
                    }

                    this._evictMissingEntryUnlocked(existingQueueById, requestModel.id, cachedOrderNoBeforeRead);
                }

                await this._insertRequestUnlocked(existingQueueById, requestModel, options.forefront);

                result.processedRequests.push({
                    requestId: requestModel.id,
                    uniqueKey: requestModel.uniqueKey,
                    // We return wasAlreadyHandled: false even though the request may
                    // have been added as handled, because that's how API behaves.
                    wasAlreadyHandled: false,
                    wasAlreadyPresent: false,
                });
            }

            existingQueueById.updateTimestamps(true);

            return result;
        } finally {
            existingQueueById.mutex.shift();
        }
    }

    async getRequest(id: string): Promise<storage.RequestOptions | undefined> {
        s.string.parse(id);
        const queue = await this.getQueue();
        await queue.mutex.wait();

        try {
            const entry = queue.requests.get(id);
            if (!entry) {
                return undefined;
            }

            const cachedOrderNoBeforeRead = entry.orderNo;
            const loaded = await entry.get(queue.client.persistStorage);
            if (!loaded) {
                this._evictMissingEntryUnlocked(queue, id, cachedOrderNoBeforeRead);
                return undefined;
            }

            return this._jsonToRequest(loaded.json);
        } finally {
            queue.mutex.shift();
        }
    }

    async updateRequest(
        request: storage.UpdateRequestSchema,
        options: storage.RequestOptions = {},
    ): Promise<storage.QueueOperationInfo> {
        requestShape.parse(request);
        requestOptionsShape.parse(options);

        const existingQueueById = await findRequestQueueByPossibleId(this.client, this.name ?? this.id);

        if (!existingQueueById) {
            this.throwOnNonExisting(StorageTypes.RequestQueue);
        }

        const requestModel = this._createInternalRequest(request, options.forefront);

        await existingQueueById.mutex.wait();

        try {
            const existingRequestEntry = existingQueueById.requests.get(requestModel.id);

            // Undefined means that the request is not present in the queue.
            // We need to insert it, to behave the same as API.
            if (!existingRequestEntry) {
                await this._insertRequestUnlocked(existingQueueById, requestModel, options.forefront);
                existingQueueById.updateTimestamps(true);

                return {
                    requestId: requestModel.id,
                    wasAlreadyHandled: false,
                    wasAlreadyPresent: false,
                };
            }

            const cachedOrderNoBeforeRead = existingRequestEntry.orderNo;
            let previousOrderNo: number | null = null;
            const requestIsHandledAfterUpdate = requestModel.orderNo === null;

            const updated = await existingRequestEntry.updateConditionally((existingRequest) => {
                const now = Date.now();
                const isLocked = existingRequest.orderNo !== null && Math.abs(existingRequest.orderNo) > now;

                if (isLocked && existingRequest.lockedBy !== this.clientKey) {
                    throw new Error(
                        `Request with ID ${requestModel.id} is locked by another client in queue ${existingQueueById.name ?? existingQueueById.id}`,
                    );
                }

                // Prevent a stale clientKey from resurrecting a request that another client already marked handled
                if (
                    existingRequest.orderNo === null &&
                    !requestIsHandledAfterUpdate &&
                    this.clientKey !== undefined &&
                    existingRequest.lockedBy !== undefined &&
                    existingRequest.lockedBy !== this.clientKey
                ) {
                    throw new Error(
                        `Request with ID ${requestModel.id} has already been handled by another client in queue ${existingQueueById.name ?? existingQueueById.id}`,
                    );
                }

                previousOrderNo = existingRequest.orderNo;

                if (!requestIsHandledAfterUpdate && isLocked) {
                    const absOrderNo = Math.abs(existingRequest.orderNo!);
                    return {
                        ...requestModel,
                        orderNo: options.forefront || existingRequest.orderNo! < 0 ? -absOrderNo : absOrderNo,
                        lockedBy: existingRequest.lockedBy,
                    };
                }

                if (requestIsHandledAfterUpdate) {
                    return {
                        ...requestModel,
                        lockedBy: this.clientKey ?? existingRequest.lockedBy,
                    };
                }

                return requestModel;
            });

            if (updated === undefined) {
                this._evictMissingEntryUnlocked(existingQueueById, requestModel.id, cachedOrderNoBeforeRead);

                await this._insertRequestUnlocked(existingQueueById, requestModel, options.forefront);
                existingQueueById.updateTimestamps(true);

                return {
                    requestId: requestModel.id,
                    wasAlreadyHandled: false,
                    wasAlreadyPresent: false,
                };
            }

            const isRequestHandledStateChanging = typeof previousOrderNo !== typeof requestModel.orderNo;
            const requestWasHandledBeforeUpdate = previousOrderNo === null;

            if (isRequestHandledStateChanging) {
                existingQueueById.pendingRequestCount += requestWasHandledBeforeUpdate ? 1 : -1;
                existingQueueById.handledRequestCount += requestWasHandledBeforeUpdate ? -1 : 1;
            }

            if (requestIsHandledAfterUpdate) {
                existingQueueById.forefrontRequestIds = existingQueueById.forefrontRequestIds.filter(
                    (itemId) => itemId !== requestModel.id,
                );
            } else if (options.forefront) {
                existingQueueById.forefrontRequestIds = existingQueueById.forefrontRequestIds.filter(
                    (itemId) => itemId !== requestModel.id,
                );
                existingQueueById.forefrontRequestIds.push(requestModel.id);
            }

            existingQueueById.updateTimestamps(true);

            return {
                requestId: requestModel.id,
                wasAlreadyHandled: requestWasHandledBeforeUpdate,
                wasAlreadyPresent: true,
            };
        } finally {
            existingQueueById.mutex.shift();
        }
    }

    async deleteRequest(id: string): Promise<void> {
        const existingQueueById = await findRequestQueueByPossibleId(this.client, this.name ?? this.id);

        if (!existingQueueById) {
            this.throwOnNonExisting(StorageTypes.RequestQueue);
        }

        await existingQueueById.mutex.wait();

        try {
            const entry = existingQueueById.requests.get(id);

            if (entry) {
                const cachedOrderNoBeforeRead = entry.orderNo;
                const request = await entry.get();

                existingQueueById.requests.delete(id);
                existingQueueById.forefrontRequestIds = existingQueueById.forefrontRequestIds.filter(
                    (itemId) => itemId !== id,
                );

                const effectiveOrderNo = request ? request.orderNo : cachedOrderNoBeforeRead;
                if (effectiveOrderNo === null) {
                    existingQueueById.handledRequestCount = Math.max(0, existingQueueById.handledRequestCount - 1);
                } else {
                    existingQueueById.pendingRequestCount = Math.max(0, existingQueueById.pendingRequestCount - 1);
                }

                existingQueueById.updateTimestamps(true);

                await entry.delete();
            }
        } finally {
            existingQueueById.mutex.shift();
        }
    }

    toRequestQueueInfo(): storage.RequestQueueInfo {
        return {
            accessedAt: this.accessedAt,
            createdAt: this.createdAt,
            hadMultipleClients: false,
            handledRequestCount: this.handledRequestCount,
            id: this.id,
            modifiedAt: this.modifiedAt,
            name: this.name,
            pendingRequestCount: this.pendingRequestCount,
            stats: {},
            totalRequestCount: this.requests.size,
            userId: '1',
        };
    }

    private updateTimestamps(hasBeenModified: boolean) {
        this.accessedAt = new Date();

        if (hasBeenModified) {
            this.modifiedAt = new Date();
        }

        const data = {
            ...this.toRequestQueueInfo(),
            forefrontRequestIds: this.forefrontRequestIds,
        };

        scheduleBackgroundTask({
            action: 'update-metadata',
            data,
            entityType: 'requestQueues',
            entityDirectory: this.requestQueueDirectory,
            id: this.name ?? this.id,
            writeMetadata: this.client.writeMetadata,
            persistStorage: this.client.persistStorage,
        });
    }

    private _jsonToRequest<T>(requestJson?: string): T | undefined {
        if (!requestJson) return undefined;
        const request = JSON.parse(requestJson);
        return purgeNullsFromObject(request);
    }

    private _createInternalRequest(request: storage.RequestSchema, forefront?: boolean): InternalRequest {
        const orderNo = this._calculateOrderNo(request, forefront);
        const id = uniqueKeyToRequestId(request.uniqueKey);

        if (request.id && request.id !== id) {
            throw new Error('Request ID does not match its uniqueKey.');
        }

        const json = JSON.stringify({ ...request, id });
        return {
            id,
            json,
            method: request.method,
            orderNo,
            retryCount: request.retryCount ?? 0,
            uniqueKey: request.uniqueKey,
            url: request.url,
        };
    }

    private _calculateOrderNo(request: storage.RequestSchema, forefront?: boolean) {
        if (request.handledAt) return null;

        const timestamp = Date.now();

        return forefront ? -timestamp : timestamp;
    }
}
