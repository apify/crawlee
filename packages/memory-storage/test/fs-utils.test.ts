import { lockAndCallback } from '../src/background-handler/fs-utils';

const mockLock = vitest.hoisted(() => vitest.fn());

vitest.mock('proper-lockfile', () => ({
    lock: mockLock,
}));

function createErrnoError(code: string, syscall?: string): NodeJS.ErrnoException {
    const error = new Error(`${code}: ${syscall ?? 'lock'}`) as NodeJS.ErrnoException;
    error.code = code;
    if (syscall) {
        error.syscall = syscall;
    }
    return error;
}

describe('lockAndCallback', () => {
    beforeEach(() => {
        mockLock.mockReset();
    });

    test('retries transient EPERM stat errors during lock acquisition', async () => {
        const release = vitest.fn(async () => {});
        mockLock
            .mockRejectedValueOnce(createErrnoError('EPERM', 'stat'))
            .mockRejectedValueOnce(createErrnoError('EBUSY', 'mkdir'))
            .mockResolvedValueOnce(release);

        const result = await lockAndCallback('/tmp/request.json', async () => 'ok', 3, 1);

        expect(result).toBe('ok');
        expect(mockLock).toHaveBeenCalledTimes(3);
        expect(release).toHaveBeenCalledTimes(1);
    });

    test('rethrows persistent EPERM stat errors once retries are exhausted', async () => {
        const error = createErrnoError('EPERM', 'stat');
        mockLock.mockRejectedValue(error);

        await expect(lockAndCallback('/tmp/request.json', async () => 'ok', 2, 1)).rejects.toBe(error);
        expect(mockLock).toHaveBeenCalledTimes(3);
    });

    test('does not retry non-lock EPERM syscalls or errors thrown by the callback', async () => {
        const openError = createErrnoError('EPERM', 'open');
        mockLock.mockRejectedValueOnce(openError);

        await expect(lockAndCallback('/tmp/request.json', async () => 'ok', 3, 1)).rejects.toBe(openError);
        expect(mockLock).toHaveBeenCalledTimes(1);

        const release = vitest.fn(async () => {});
        const callbackError = createErrnoError('ELOCKED');
        mockLock.mockReset().mockResolvedValueOnce(release);

        const callback = vitest.fn(async () => {
            throw callbackError;
        });

        await expect(lockAndCallback('/tmp/request.json', callback, 3, 1)).rejects.toBe(callbackError);
        expect(mockLock).toHaveBeenCalledTimes(1);
        expect(callback).toHaveBeenCalledTimes(1);
        expect(release).toHaveBeenCalledTimes(1);
    });
});
