import { setTimeout as sleep } from 'node:timers/promises';

import { BasicCrawler } from '@crawlee/basic';
import type { EventManager } from '@crawlee/core';
import {
    Configuration,
    EventType,
    KeyValueStore,
    MemoryStorageBackend,
    RequestQueue,
    serviceLocator,
} from '@crawlee/core';

describe('EventManager', () => {
    beforeEach(() => {
        serviceLocator.setConfiguration(new Configuration({ persistStateIntervalMillis: 20 }));
        serviceLocator.setStorageBackend(new MemoryStorageBackend());
    });

    afterEach(async () => {
        await serviceLocator.getEventManager().close();
    });

    async function waitForPersistState(events: EventManager) {
        await new Promise<void>((resolve) => {
            const listener = () => {
                events.off(EventType.PERSIST_STATE, listener);
                resolve();
            };
            events.on(EventType.PERSIST_STATE, listener);
        });
        await events.waitForAllListenersToComplete();
    }

    test('a crawler with its own configuration shares the event manager of the process', async () => {
        let crawlerEvents: EventManager | undefined;

        const crawler = new BasicCrawler({
            configuration: new Configuration({ persistStateIntervalMillis: 20 }),
            storageBackend: new MemoryStorageBackend(),
            requestHandler: () => {
                crawlerEvents = serviceLocator.getEventManager();
            },
        });

        await crawler.run(['https://example.com']);

        expect(crawlerEvents).toBe(serviceLocator.getEventManager());
    });

    test('an auto-saved value is persisted periodically without a crawler', async () => {
        const store = await KeyValueStore.open();
        const state = await store.getAutoSavedValue<Record<string, unknown>>('state', {});
        state.foo = 'bar';

        await waitForPersistState(serviceLocator.getEventManager());

        expect(await store.getValue('state')).toEqual({ foo: 'bar' });
    });

    test('a crawler run does not stop the event manager for anything else', async () => {
        const store = await KeyValueStore.open();
        const state = await store.getAutoSavedValue<Record<string, unknown>>('state', {});

        await new BasicCrawler({ requestHandler: () => {} }).run(['https://example.com']);

        state.foo = 'bar';
        await waitForPersistState(serviceLocator.getEventManager());

        expect(await store.getValue('state')).toEqual({ foo: 'bar' });
    });

    test('a self-started event manager emits a final persistState before the process exits', async () => {
        serviceLocator.reset();
        serviceLocator.setConfiguration(new Configuration({ persistStateIntervalMillis: 60_000 }));
        serviceLocator.setStorageBackend(new MemoryStorageBackend());

        const store = await KeyValueStore.open();
        const state = await store.getAutoSavedValue<Record<string, unknown>>('state', {});
        state.foo = 'bar';

        process.emit('beforeExit', 0);
        await serviceLocator.getEventManager().waitForAllListenersToComplete();

        expect(await store.getValue('state')).toEqual({ foo: 'bar' });
    });

    test('emitting after close() does not start the event manager again', async () => {
        const events = serviceLocator.getEventManager();
        const listener = vitest.fn();
        events.on(EventType.PERSIST_STATE, listener);

        await events.close();
        listener.mockClear();

        events.emit(EventType.EXIT);
        await sleep(100);

        expect(listener).not.toHaveBeenCalled();
    });

    test('an explicitly initialized event manager is left to its owner on exit', async () => {
        const events = serviceLocator.getEventManager();
        await events.init();

        const listener = vitest.fn();
        events.on(EventType.PERSIST_STATE, listener);
        listener.mockClear();

        process.emit('beforeExit', 0);
        expect(listener).not.toHaveBeenCalled();

        await events.close();
        expect(listener).toHaveBeenCalledTimes(1);
    });

    test('systemInfo is only sampled while something listens to it', async () => {
        const events = serviceLocator.getEventManager();
        const listener = vitest.fn();

        events.on(EventType.SYSTEM_INFO, listener);
        await vitest.waitFor(() => expect(listener).toHaveBeenCalled());

        events.off(EventType.SYSTEM_INFO, listener);
        await events.waitForAllListenersToComplete();
        listener.mockClear();

        const otherListener = vitest.fn();
        events.on(EventType.PERSIST_STATE, otherListener);
        await sleep(100);

        expect(listener).not.toHaveBeenCalled();
    });

    test('systemInfo listeners that outlive close() are served again once the manager restarts', async () => {
        const events = serviceLocator.getEventManager();
        const listener = vitest.fn();

        events.on(EventType.SYSTEM_INFO, listener);
        await vitest.waitFor(() => expect(listener).toHaveBeenCalled());

        await events.close();
        listener.mockClear();

        events.on(EventType.PERSIST_STATE, () => {});
        await vitest.waitFor(() => expect(listener).toHaveBeenCalled());
    });

    test.each([EventType.MIGRATING, EventType.ABORTING, EventType.EXIT])(
        'replays %s to listeners attached after it was emitted',
        (event) => {
            const events = serviceLocator.getEventManager();
            const payload = { reason: 'platform' };

            events.emit(event, payload);

            const listener1 = vitest.fn();
            events.on(event, listener1);
            expect(listener1).toHaveBeenCalledTimes(1);
            expect(listener1).toHaveBeenCalledWith(payload);

            const listener2 = vitest.fn();
            events.on(event, listener2);
            expect(listener2).toHaveBeenCalledTimes(1);
            expect(listener2).toHaveBeenCalledWith(payload);
            expect(listener1).toHaveBeenCalledTimes(1);
        },
    );

    test('replays only the latest payload when a lifecycle event is emitted multiple times', () => {
        const events = serviceLocator.getEventManager();

        events.emit(EventType.MIGRATING, { attempt: 1 });
        events.emit(EventType.MIGRATING, { attempt: 2 });

        const listener = vitest.fn();
        events.on(EventType.MIGRATING, listener);

        expect(listener).toHaveBeenCalledTimes(1);
        expect(listener).toHaveBeenCalledWith({ attempt: 2 });
    });

    test('replays a lifecycle event to late listeners even if another listener was already attached', () => {
        const events = serviceLocator.getEventManager();
        const earlyListener = vitest.fn();
        events.on(EventType.MIGRATING, earlyListener);

        events.emit(EventType.MIGRATING, { source: 'ws' });

        const lateListener = vitest.fn();
        events.on(EventType.MIGRATING, lateListener);

        expect(earlyListener).toHaveBeenCalledTimes(1);
        expect(earlyListener).toHaveBeenCalledWith({ source: 'ws' });
        expect(lateListener).toHaveBeenCalledTimes(1);
        expect(lateListener).toHaveBeenCalledWith({ source: 'ws' });
    });

    test('waitForAllListenersToComplete() awaits async listeners invoked via replay', async () => {
        const events = serviceLocator.getEventManager();
        events.emit(EventType.MIGRATING);

        let completed = false;
        events.on(EventType.MIGRATING, async () => {
            await sleep(30);
            completed = true;
        });

        expect(completed).toBe(false);
        const waited = await events.waitForAllListenersToComplete();
        expect(waited).toBe(true);
        expect(completed).toBe(true);
    });

    test('close() clears remembered lifecycle events so a restarted manager does not replay stale ones', async () => {
        const events = serviceLocator.getEventManager();
        await events.init();

        events.emit(EventType.MIGRATING);
        events.emit(EventType.ABORTING);
        await events.close();

        const migratingListener = vitest.fn();
        const abortingListener = vitest.fn();
        events.on(EventType.MIGRATING, migratingListener);
        events.on(EventType.ABORTING, abortingListener);

        expect(migratingListener).not.toHaveBeenCalled();
        expect(abortingListener).not.toHaveBeenCalled();
    });

    test('does not replay non-lifecycle events to late listeners', () => {
        const events = serviceLocator.getEventManager();

        events.emit(EventType.PERSIST_STATE, { isMigrating: false });
        events.emit(EventType.SYSTEM_INFO, {});
        events.emit(EventType.STATUS_MESSAGE, { crawlerId: 'test', message: 'hello' });

        const persistListener = vitest.fn();
        const systemInfoListener = vitest.fn();
        const statusListener = vitest.fn();

        events.on(EventType.PERSIST_STATE, persistListener);
        events.on(EventType.SYSTEM_INFO, systemInfoListener);
        events.on(EventType.STATUS_MESSAGE, statusListener);

        expect(persistListener).not.toHaveBeenCalled();
        expect(systemInfoListener).not.toHaveBeenCalled();
        expect(statusListener).not.toHaveBeenCalled();
    });

    test('a listener can unsubscribe itself during replay', () => {
        const events = serviceLocator.getEventManager();
        events.emit(EventType.MIGRATING);

        const listener = vitest.fn(() => {
            events.off(EventType.MIGRATING, listener);
        });
        events.on(EventType.MIGRATING, listener);

        expect(listener).toHaveBeenCalledTimes(1);
        expect(events.listenerCount(EventType.MIGRATING)).toBe(0);
    });

    test('RequestQueue opened after migrating was emitted pauses fetching immediately', async () => {
        const events = serviceLocator.getEventManager();
        await events.init();
        events.emit(EventType.MIGRATING);

        const queue = await RequestQueue.open('late-migrating-queue');
        await queue.addRequest({ url: 'https://example.com' });

        expect(await queue.fetchNextRequest()).toBeNull();
    });
});
