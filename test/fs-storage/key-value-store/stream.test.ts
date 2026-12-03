import { EventEmitter } from 'node:events';
import { rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { PassThrough, Readable } from 'node:stream';

import { FileSystemStorageBackend } from '@crawlee/fs-storage';

describe('KeyValueStore should drain streams when setting records', () => {
    const localDataDirectory = resolve(__dirname, './tmp/stream');
    const storage = new FileSystemStorageBackend({ localDataDirectory });

    const fsStream = Readable.from([Buffer.from('hello'), Buffer.from('world')]);

    afterAll(async () => {
        await rm(localDataDirectory, { force: true, recursive: true });
    });

    test('should drain stream', async () => {
        const defaultStore = await storage.createKeyValueStoreBackend({ name: 'default' });

        await defaultStore.setValue({ key: 'streamz', value: fsStream, contentType: 'text/plain' });

        expect(fsStream.destroyed).toBeTruthy();

        const record = await defaultStore.getValue('streamz');
        expect(record!.value.toString('utf8')).toEqual('helloworld');
    });

    test('should accept pipeable streams that are not a Node.js Readable', async () => {
        const defaultStore = await storage.createKeyValueStoreBackend({ name: 'default' });

        // Mimics minipass (e.g. the `tar` package's streams): pipeable and async-iterable, but not a `Readable`.
        class MinipassLike extends EventEmitter {
            pipe<T>(destination: T): T {
                return destination;
            }

            async *[Symbol.asyncIterator]() {
                yield Buffer.from('hello');
                yield Buffer.from('world');
            }
        }

        await defaultStore.setValue({
            key: 'minipass',
            value: new MinipassLike() as unknown as NodeJS.ReadableStream,
            contentType: 'text/plain',
        });

        const record = await defaultStore.getValue('minipass');
        expect(record!.value.toString('utf8')).toEqual('helloworld');
    });

    test('should accept Web ReadableStreams', async () => {
        const defaultStore = await storage.createKeyValueStoreBackend({ name: 'default' });

        const webStream = new ReadableStream({
            start(controller) {
                controller.enqueue(Buffer.from('hello'));
                controller.enqueue(Buffer.from('world'));
                controller.close();
            },
        });
        await defaultStore.setValue({ key: 'webstream', value: webStream, contentType: 'text/plain' });

        const record = await defaultStore.getValue('webstream');
        expect(record!.value.toString('utf8')).toEqual('helloworld');
    });

    test.each([
        [
            'web',
            () =>
                new ReadableStream({
                    start(controller) {
                        controller.enqueue('hello');
                        controller.enqueue('world');
                        controller.close();
                    },
                }),
        ],
        ['object-mode Readable', () => Readable.from(['hello', 'world'])],
        ['utf8-encoded Readable', () => new PassThrough({ encoding: 'utf8' }).end('helloworld')],
    ])('should record the byte size of a %s stream of strings', async (_, makeStream) => {
        const defaultStore = await storage.createKeyValueStoreBackend({ name: 'default' });

        await defaultStore.setValue({ key: 'strings', value: makeStream() });

        const { items } = await defaultStore.listKeys();
        expect(items.find((item) => item.key === 'strings')?.size).toBe(10);
        expect((await defaultStore.getValue('strings'))!.value.toString('utf8')).toEqual('helloworld');
    });
});
