import type { InternalRequest } from '../../resource-clients/request-queue';
import type { StorageImplementation } from '../common';

export class RequestQueueMemoryEntry implements StorageImplementation<InternalRequest> {
    private data!: InternalRequest;

    public orderNo?: number | null;

    async get() {
        return this.data;
    }

    update(data: InternalRequest) {
        this.data = data;
        this.orderNo = data.orderNo;
    }

    async updateConditionally(
        updater: (data: InternalRequest) => InternalRequest | null,
    ): Promise<InternalRequest | null | undefined> {
        if (!this.data) {
            return undefined;
        }

        const updated = updater(this.data);
        if (!updated) {
            return null;
        }

        this.data = updated;
        this.orderNo = updated.orderNo;

        return updated;
    }

    delete() {
        // No-op
    }
}
