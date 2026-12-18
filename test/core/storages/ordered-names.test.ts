import type * as Core from '@crawlee/core';

// A fresh module forgets the names claimed in this process. Passing the previous module's backend keeps the record,
// which makes the fresh import a restart.
async function importFresh(storageBackend?: Core.StorageBackend): Promise<typeof Core> {
    vitest.resetModules();
    const core = await import('@crawlee/core');
    core.serviceLocator.setStorageBackend(storageBackend ?? new core.MemoryStorageBackend());
    return core;
}

describe('claimOrderedName', () => {
    test('refuses a name recorded for another owner', async () => {
        const before = await importFresh();
        await before.claimOrderedName('listing', 'name-0');

        const after = await importFresh(before.serviceLocator.getStorageBackend());

        await expect(after.claimOrderedName('detail', 'name-0')).rejects.toThrow(/'name-0' belongs to the listing/);
    });

    test('refuses a new name for an owner recorded under one nothing has claimed since the restart', async () => {
        const before = await importFresh();
        await before.claimOrderedName('listing', 'name-0');

        const after = await importFresh(before.serviceLocator.getStorageBackend());

        await expect(after.claimOrderedName('listing', 'name-1')).rejects.toThrow(
            /would use a new 'name-1' instead of its own 'name-0'/,
        );
    });

    test('warns about owners that only their names tell apart', async () => {
        const { claimOrderedName, serviceLocator } = await importFresh();
        const loggerSpy = vitest.spyOn(serviceLocator.getLogger(), 'warningOnce');

        await claimOrderedName('listing', 'name-0');
        expect(loggerSpy).not.toHaveBeenCalled();

        await claimOrderedName('listing', 'name-1');
        expect(loggerSpy).toHaveBeenCalledWith(expect.stringContaining('cannot tell them apart'));
    });
});
