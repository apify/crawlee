import {
    ArgumentValidationError,
    assertJsonSerializable,
    Dataset,
    KeyValueStore,
    MemoryStorageBackend,
    serviceLocator,
} from '@crawlee/core';
import type { Dictionary } from '@crawlee/types';

import { MAX_PAYLOAD_SIZE_BYTES } from '@apify/consts';
import { parquetReadObjects } from 'hyparquet';

beforeEach(async () => {
    serviceLocator.setStorageBackend(new MemoryStorageBackend());
});

describe('dataset', () => {
    beforeEach(async () => {
        vitest.clearAllMocks();
    });

    describe('remote', () => {
        const mockData = (bytes: number) => 'x'.repeat(bytes);

        test('should work', async () => {
            const dataset = await Dataset.open();

            const pushDataSpy = vitest.spyOn(dataset.backend, 'pushData');

            const mockPushData = pushDataSpy.mockResolvedValueOnce(undefined);

            await dataset.pushData({ foo: 'bar' });

            expect(mockPushData).toHaveBeenCalledTimes(1);
            expect(mockPushData).toHaveBeenCalledWith([{ foo: 'bar' }]);

            const mockPushData2 = pushDataSpy.mockResolvedValueOnce(undefined);

            await dataset.pushData([{ foo: 'hotel;' }, { foo: 'restaurant' }]);

            expect(mockPushData2).toHaveBeenCalledTimes(2);
            expect(mockPushData2).toHaveBeenCalledWith([{ foo: 'hotel;' }, { foo: 'restaurant' }]);

            const mockDrop = vitest.spyOn(dataset.backend, 'drop').mockResolvedValueOnce(undefined);

            await dataset.drop();

            expect(mockDrop).toHaveBeenCalledTimes(1);
            expect(mockDrop).toHaveBeenLastCalledWith();
        });

        test('should successfully save large data', async () => {
            const half = mockData(MAX_PAYLOAD_SIZE_BYTES / 2);

            const dataset = await Dataset.open();

            const mockPushData = vitest.spyOn(dataset.backend, 'pushData');
            mockPushData.mockResolvedValueOnce(undefined);

            await dataset.pushData([{ foo: half }, { bar: half }]);

            expect(mockPushData).toHaveBeenCalledTimes(1);
            expect(mockPushData).toHaveBeenCalledWith([{ foo: half }, { bar: half }]);
        });

        test('should successfully save lots of small data', async () => {
            const count = 20;
            const string = mockData(MAX_PAYLOAD_SIZE_BYTES / count);
            const chunk = { foo: string, bar: 'baz' };
            const data = Array(count).fill(chunk);

            const dataset = await Dataset.open();

            const mockPushData = vitest.spyOn(dataset.backend, 'pushData');
            mockPushData.mockResolvedValueOnce(undefined);

            await dataset.pushData(data);

            expect(mockPushData).toHaveBeenCalledTimes(1);
            expect(mockPushData).toHaveBeenCalledWith(data);
        });

        test('getData() should work', async () => {
            const dataset = await Dataset.open();

            const expected = {
                items: [{ foo: 'bar' }, { foo: 'hotel' }],
                limit: 2,
                total: 1000,
                offset: 3,
                count: 2,
                desc: false,
            };

            const mockGetData = vitest.spyOn(dataset.backend, 'getData');
            mockGetData.mockResolvedValueOnce(expected);

            const result = await dataset.getData({ limit: 2, offset: 3 });

            expect(mockGetData).toHaveBeenLastCalledWith({
                limit: 2,
                offset: 3,
            });

            expect(result).toEqual(expected);

            vitest.spyOn(dataset.backend, 'getData').mockImplementation(() => {
                throw new Error('Cannot create a string longer than 0x3fffffe7 characters');
            });
            await expect(dataset.getData()).rejects.toThrow(
                'dataset.getData(): The response is too large for parsing. You can fix this by lowering the "limit" option.',
            );
        });

        test('getInfo() should work', async () => {
            const dataset = await Dataset.open();

            const expected: Awaited<ReturnType<Dataset['getInfo']>> = {
                id: 'WkzbQMuFYuamGv3YF',
                name: 'd7b9MDYsbtX5L7XAj',
                createdAt: new Date('2015-12-12T07:34:14.202Z'),
                modifiedAt: new Date('2015-12-13T08:36:13.202Z'),
                accessedAt: new Date('2015-12-14T08:36:13.202Z'),
                itemCount: 14,
            };

            const mockGetDataset = vitest.spyOn(dataset.backend, 'getMetadata');
            mockGetDataset.mockResolvedValueOnce(expected);

            const result = await dataset.getInfo();

            expect(result).toEqual(expected);
        });

        const getRemoteDataset = async () => {
            const dataset = await Dataset.open();

            const firstResolve = {
                items: [{ foo: 'a' }, { foo: 'b' }],
                limit: 2,
                total: 4,
                offset: 0,
                count: 2,
                desc: false,
            };

            const secondResolve = {
                items: [{ foo: 'c' }, { foo: 'd' }],
                limit: 2,
                total: 4,
                offset: 2,
                count: 2,
                desc: false,
            };

            const mockGetData = vitest.spyOn(dataset.backend, 'getData');
            mockGetData.mockResolvedValueOnce(firstResolve);
            mockGetData.mockResolvedValueOnce(secondResolve);

            const restoreAndVerify = () => {
                expect(mockGetData).toHaveBeenCalledTimes(2);
                expect(mockGetData).toHaveBeenNthCalledWith(1, {
                    limit: 2,
                    offset: 0,
                });
                expect(mockGetData).toHaveBeenNthCalledWith(2, {
                    limit: 2,
                    offset: 2,
                });
            };

            return { dataset, restoreAndVerify };
        };

        test('forEach() should work', async () => {
            const { dataset, restoreAndVerify } = await getRemoteDataset();

            const items: Dictionary[] = [];
            const indexes: number[] = [];
            const result = await dataset.forEach(
                (item, index) => {
                    items.push(item);
                    indexes.push(index);
                },
                {
                    limit: 2,
                },
            );
            expect(result).toEqual(undefined);
            expect(items).toEqual([{ foo: 'a' }, { foo: 'b' }, { foo: 'c' }, { foo: 'd' }]);
            expect(indexes).toEqual([0, 1, 2, 3]);

            restoreAndVerify();
        });

        test('map() should work', async () => {
            const { dataset, restoreAndVerify } = await getRemoteDataset();

            const result = await dataset.map(
                (item, index) => {
                    return { index, bar: 'xxx', ...item };
                },
                {
                    limit: 2,
                },
            );

            expect(result).toEqual([
                { foo: 'a', index: 0, bar: 'xxx' },
                { foo: 'b', index: 1, bar: 'xxx' },
                { foo: 'c', index: 2, bar: 'xxx' },
                { foo: 'd', index: 3, bar: 'xxx' },
            ]);

            restoreAndVerify();
        });

        test('map() should support promises', async () => {
            const { dataset, restoreAndVerify } = await getRemoteDataset();

            const result = await dataset.map(
                async (item, index) => {
                    const res = { index, bar: 'xxx', ...item };
                    return Promise.resolve(res);
                },
                {
                    limit: 2,
                },
            );

            expect(result).toEqual([
                { foo: 'a', index: 0, bar: 'xxx' },
                { foo: 'b', index: 1, bar: 'xxx' },
                { foo: 'c', index: 2, bar: 'xxx' },
                { foo: 'd', index: 3, bar: 'xxx' },
            ]);

            restoreAndVerify();
        });

        test('reduce() should work', async () => {
            const { dataset, restoreAndVerify } = await getRemoteDataset();

            const result = await dataset.reduce(
                (memo, item, index) => {
                    item.index = index;
                    item.bar = 'xxx';

                    return memo.concat(item);
                },
                [] as unknown[],
                {
                    limit: 2,
                },
            );

            expect(result).toEqual([
                { foo: 'a', index: 0, bar: 'xxx' },
                { foo: 'b', index: 1, bar: 'xxx' },
                { foo: 'c', index: 2, bar: 'xxx' },
                { foo: 'd', index: 3, bar: 'xxx' },
            ]);

            restoreAndVerify();
        });

        test('reduce() should support promises', async () => {
            const { dataset, restoreAndVerify } = await getRemoteDataset();

            const result = await dataset.reduce(
                async (memo, item, index) => {
                    item.index = index;
                    item.bar = 'xxx';

                    return Promise.resolve(memo.concat(item));
                },
                [] as unknown[],
                {
                    limit: 2,
                },
            );

            expect(result).toEqual([
                { foo: 'a', index: 0, bar: 'xxx' },
                { foo: 'b', index: 1, bar: 'xxx' },
                { foo: 'c', index: 2, bar: 'xxx' },
                { foo: 'd', index: 3, bar: 'xxx' },
            ]);

            restoreAndVerify();
        });

        test('reduce() uses first value as memo if no memo is provided', async () => {
            const dataset = await Dataset.open();
            const mockGetData = vitest.spyOn(dataset.backend, 'getData');
            mockGetData.mockResolvedValueOnce({
                items: [{ foo: 4 }, { foo: 5 }],
                limit: 2,
                total: 4,
                offset: 0,
                count: 2,
                desc: false,
            });
            mockGetData.mockResolvedValueOnce({
                items: [{ foo: 4 }, { foo: 1 }],
                limit: 2,
                total: 4,
                offset: 2,
                count: 2,
                desc: true,
            });

            const calledForIndexes: number[] = [];

            const result = await dataset.reduce(
                async (memo, item, index) => {
                    calledForIndexes.push(index);
                    return Promise.resolve(memo.foo > item.foo ? memo : item);
                },
                undefined,
                {
                    limit: 2,
                },
            );

            expect(mockGetData).toHaveBeenCalledTimes(2);
            expect(mockGetData).toHaveBeenNthCalledWith(1, {
                limit: 2,
                offset: 0,
            });
            expect(mockGetData).toHaveBeenNthCalledWith(2, {
                limit: 2,
                offset: 2,
            });

            expect(result!.foo).toBe(5);
            expect(calledForIndexes).toEqual([1, 2, 3]);
        });
    });

    describe('pushData', () => {
        test('throws on invalid args', async () => {
            const dataset = await Dataset.open();
            const dataErrMsg = /Invalid input: expected object/;
            // @ts-expect-error JS-side validation
            await expect(dataset.pushData()).rejects.toThrow(ArgumentValidationError);
            // @ts-expect-error JS-side validation
            await expect(dataset.pushData()).rejects.toThrow(dataErrMsg);
            // @ts-expect-error JS-side validation
            await expect(dataset.pushData('')).rejects.toThrow(dataErrMsg);
            // @ts-expect-error JS-side validation
            await expect(dataset.pushData(123)).rejects.toThrow(dataErrMsg);
            // @ts-expect-error JS-side validation
            await expect(dataset.pushData(true)).rejects.toThrow(dataErrMsg);
            // @ts-expect-error JS-side validation
            await expect(dataset.pushData(false)).rejects.toThrow(dataErrMsg);
            await expect(dataset.pushData(() => {})).rejects.toThrow(
                'Data item at index 0 is not an object. You can push only objects into a dataset.',
            );

            const circularObj = {} as Dictionary;
            circularObj.xxx = circularObj;
            const jsonErrMsg = 'Converting circular structure to JSON';
            await expect(dataset.pushData(circularObj)).rejects.toThrow(jsonErrMsg);
        });

        test('stores independent snapshots, not object references', async () => {
            const dataset = await Dataset.open({ name: `test-snapshots-${Date.now()}` });
            const mutableData = { rand: 0, counter: 0 };

            await dataset.pushData(mutableData);
            mutableData.rand = Math.random();
            mutableData.counter = 1;
            await dataset.pushData(mutableData);
            mutableData.rand = Math.random();
            mutableData.counter = 2;
            await dataset.pushData(mutableData);

            const { items } = await dataset.getData();

            expect(items).toHaveLength(3);
            expect(items[0]).toEqual({ rand: 0, counter: 0 });
            expect(items[1].counter).toBe(1);
            expect(items[2].counter).toBe(2);

            // Each push must store an independent snapshot — items should not be the same reference
            expect(items[0]).not.toBe(items[1]);
            expect(items[1]).not.toBe(items[2]);
        });
    });

    test('getData returns rows independent of storage', async () => {
        const dataset = await Dataset.open<{ price: { amount: number }; tags: string[] }>();
        const product = { price: { amount: 25 }, tags: ['books'] };
        await dataset.pushData(product);

        const [item] = (await dataset.getData()).items;
        item.price.amount = 15;
        item.tags.push('sale');

        expect((await dataset.getData()).items).toEqual([product]);
    });

    describe('utils', () => {
        test('assertJsonSerializable() works', () => {
            // Valid objects
            expect(() => assertJsonSerializable({})).not.toThrow();
            expect(() => assertJsonSerializable({ foo: 'bar' })).not.toThrow();
            expect(() => assertJsonSerializable({ foo: 'bar' }, 1)).not.toThrow();
            // Circular reference
            const bad = {} as Dictionary;
            bad.bad = bad;
            expect(() => assertJsonSerializable(bad)).toThrow('not serializable to JSON');
            // Non-objects
            expect(() => assertJsonSerializable('hello')).toThrow('not an object');
            expect(() => assertJsonSerializable([])).toThrow('not an object');
            expect(() => assertJsonSerializable(['a', 'b'])).toThrow('not an object');
            // With index in error message
            expect(() => assertJsonSerializable('hello', 3)).toThrow('at index 3');
        });
        describe('exportToJSON', () => {
            const dataToPush = [
                {
                    hello: 'world 1',
                    foo: 'bar 1',
                },
                {
                    foo: 'bar 2',
                    hello: 'world 2',
                },
                {
                    hello: 'world 3',
                    foo: 'bar 3',
                },
            ];

            it('Should work', async () => {
                const dataset = await Dataset.open({ name: Math.random().toString(36) });
                await dataset.pushData(dataToPush);
                await dataset.exportToJSON('HELLO');

                const kvData = await KeyValueStore.getValue('HELLO');
                expect(kvData).toEqual(dataToPush);
            });

            it('Should work as a static method for the default dataset', async () => {
                await Dataset.pushData(dataToPush);
                await Dataset.exportToJSON('TEST-123-123');

                const kvData = await KeyValueStore.getValue('TEST-123-123');
                expect(kvData).toEqual(dataToPush);
            });

            it('is the default of exportTo', async () => {
                const dataset = await Dataset.open({ name: Math.random().toString(36) });
                await dataset.pushData(dataToPush);
                await dataset.exportTo('HELLO-default');

                const kvData = await KeyValueStore.getValue('HELLO-default');
                expect(kvData).toEqual(dataToPush);
            });
        });

        describe('exportToCSV', () => {
            const dataToPush = [
                {
                    hello: 'world 1',
                    foo: 'bar 1',
                },
                {
                    foo: 'bar 2',
                    hello: 'world 2',
                },
                {
                    hello: 'world 3',
                    foo: 'bar 3',
                },
            ];

            it('Should work', async () => {
                const dataset = await Dataset.open({ name: Math.random().toString(36) });
                await dataset.pushData(dataToPush);
                await dataset.exportToCSV('HELLO-csv');

                const kvData = await KeyValueStore.getValue('HELLO-csv');
                expect(kvData).toEqual('hello,foo\nworld 1,bar 1\nworld 2,bar 2\nworld 3,bar 3\n');
            });

            it('Should work as a static method for the default dataset', async () => {
                await Dataset.pushData(dataToPush);
                await Dataset.exportToCSV('TEST-123-123-csv');

                const kvData = await KeyValueStore.getValue('TEST-123-123-csv');
                expect(kvData).toEqual('hello,foo\nworld 1,bar 1\nworld 2,bar 2\nworld 3,bar 3\n');
            });
            it('should export all fields when collectAllKeys is true', async () => {
                const dataset = await Dataset.open();
                await dataset.pushData([
                    { id: 1, name: 'Alice' },
                    { id: 2, age: 30 },
                ]);

                const kvStore = await KeyValueStore.open();
                await dataset.exportTo(
                    'test.csv',
                    {
                        toKVS: { name: kvStore.name! },
                        collectAllKeys: true,
                    },
                    'text/csv',
                );

                const exported = await kvStore.getValue('test.csv');
                expect(exported).toContain('id');
                expect(exported).toContain('name');
                expect(exported).toContain('age');
            });
        });

        describe('exportToParquet', () => {
            const dataToPush = [
                { hello: 'world 1', foo: 'bar 1' },
                { foo: 'bar 2', hello: 'world 2' },
                { hello: 'world 3', foo: 'bar 3' },
            ];

            const readParquet = async (key: string, kvStore?: KeyValueStore) => {
                const value = kvStore ? await kvStore.getValue<Buffer>(key) : await KeyValueStore.getValue<Buffer>(key);
                expect(Buffer.isBuffer(value)).toBe(true);
                // Parquet files start and end with the "PAR1" magic bytes.
                expect(value!.subarray(0, 4).toString()).toBe('PAR1');
                expect(value!.subarray(-4).toString()).toBe('PAR1');
                // Copy into a standalone ArrayBuffer, a Buffer may be a view into a larger (shared) pool.
                return parquetReadObjects({ file: new Uint8Array(value!).buffer });
            };

            it('Should work', async () => {
                const dataset = await Dataset.open({ name: Math.random().toString(36) });
                await dataset.pushData(dataToPush);
                await dataset.exportToParquet('HELLO-parquet');

                const kvStore = await KeyValueStore.open();
                const record = await kvStore.getRecord('HELLO-parquet');
                expect(record?.contentType).toBe('application/vnd.apache.parquet');
                expect(await readParquet('HELLO-parquet')).toEqual(dataToPush);
            });

            it('Should work as a static method for the default dataset', async () => {
                await Dataset.pushData(dataToPush);
                await Dataset.exportToParquet('TEST-123-123-parquet');

                expect(await readParquet('TEST-123-123-parquet')).toEqual(dataToPush);
            });

            it('should write a valid empty file for an empty dataset', async () => {
                const dataset = await Dataset.open({ name: Math.random().toString(36) });
                await dataset.exportToParquet('EMPTY-parquet');

                expect(await readParquet('EMPTY-parquet')).toEqual([]);
            });

            it('should fill missing keys with null and store nested values as JSON', async () => {
                const dataset = await Dataset.open({ name: Math.random().toString(36) });
                await dataset.pushData([
                    { id: 1, name: 'Alice', meta: { tags: ['a', 'b'], score: 1.5 } },
                    { id: 2, age: 30, meta: null },
                ]);

                const kvStore = await KeyValueStore.open({ name: Math.random().toString(36) });
                await dataset.exportTo(
                    'all.parquet',
                    { toKVS: { name: kvStore.name! }, collectAllKeys: true },
                    'application/vnd.apache.parquet',
                );

                expect(await readParquet('all.parquet', kvStore)).toEqual([
                    { id: 1, name: 'Alice', meta: { tags: ['a', 'b'], score: 1.5 }, age: null },
                    { id: 2, name: null, meta: null, age: 30 },
                ]);

                // Without collectAllKeys only the first item's keys become columns, as with CSV.
                await dataset.exportToParquet('first.parquet', { toKVS: { name: kvStore.name! } });
                expect(Object.keys((await readParquet('first.parquet', kvStore))[0])).toEqual(['id', 'name', 'meta']);
            });

            it('should throw a descriptive error for mixed-type columns', async () => {
                const dataset = await Dataset.open({ name: Math.random().toString(36) });
                await dataset.pushData([{ value: 1 }, { value: 'two' }]);

                await expect(dataset.exportToParquet('MIXED-parquet')).rejects.toThrow(
                    /Failed to export the dataset to Parquet.*mixed types/s,
                );
            });

            it('should store integers outside the 32-bit range', async () => {
                const dataset = await Dataset.open({ name: Math.random().toString(36) });
                await dataset.pushData([
                    { small: 1, timestamp: 1_700_000_000_000, huge: 2 ** 60, mixed: 3_000_000_000 },
                    { small: 2, timestamp: null, huge: 1, mixed: 1.5 },
                ]);
                await dataset.exportToParquet('BIG-parquet');

                expect(await readParquet('BIG-parquet')).toEqual([
                    { small: 1, timestamp: 1_700_000_000_000n, huge: 2 ** 60, mixed: 3_000_000_000 },
                    { small: 2, timestamp: null, huge: 1, mixed: 1.5 },
                ]);
            });

            it('should infer column types from all items, not only the first ones', async () => {
                const dataset = await Dataset.open({ name: Math.random().toString(36) });
                const data: Dictionary[] = Array.from({ length: 1500 }, (_, i) => ({ id: i, price: i }));
                data[1200] = { id: 1200, price: 1.5, late: 'only here' };
                await dataset.pushData(data);
                await dataset.exportToParquet('LATE-parquet', { collectAllKeys: true });

                const rows = await readParquet('LATE-parquet');
                expect(rows).toHaveLength(1500);
                expect(rows[0]).toEqual({ id: 0, price: 0, late: null });
                expect(rows[1200]).toEqual({ id: 1200, price: 1.5, late: 'only here' });
            });

            it('should handle dates, booleans and all-null columns', async () => {
                const dataset = await Dataset.open({ name: Math.random().toString(36) });
                await dataset.pushData([
                    { when: new Date('2024-01-02T03:04:05.678Z'), flag: true, empty: null },
                    { when: null, flag: false, empty: null },
                ]);
                await dataset.exportToParquet('TYPES-parquet');

                expect(await readParquet('TYPES-parquet')).toEqual((await dataset.getData()).items);
            });

            it('should not pick up inherited properties for missing keys', async () => {
                const dataset = await Dataset.open({ name: Math.random().toString(36) });
                await dataset.pushData([{ id: 1, constructor: 'a', toString: 'b' }, { id: 2 }]);
                await dataset.exportToParquet('PROTO-parquet', { collectAllKeys: true });

                expect(await readParquet('PROTO-parquet')).toEqual([
                    { id: 1, constructor: 'a', toString: 'b' },
                    { id: 2, constructor: null, toString: null },
                ]);
            });
        });

        describe('async iterators', () => {
            const testData = [
                { id: 1, name: 'Alice' },
                { id: 2, name: 'Bob' },
                { id: 3, name: 'Charlie' },
            ];

            test('values() should iterate over all items', async () => {
                const dataset = await Dataset.open();
                await dataset.pushData(testData);

                const items = [];
                for await (const item of dataset.values()) {
                    items.push(item);
                }

                expect(items).toEqual(testData);
            });

            test('values() respects limit when iterating', async () => {
                const dataset = await Dataset.open();
                await dataset.pushData(testData);

                const items = [];
                for await (const item of dataset.values({ limit: 2 })) {
                    items.push(item);
                }

                expect(items).toHaveLength(2);
                expect(items).toEqual(testData.slice(0, 2));
            });

            test('values() respects offset when iterating', async () => {
                const dataset = await Dataset.open();
                await dataset.pushData(testData);

                const items = [];
                for await (const item of dataset.values({ offset: 1 })) {
                    items.push(item);
                }

                expect(items).toHaveLength(2);
                expect(items).toEqual(testData.slice(1));
            });

            test('entries() should iterate over index-item pairs', async () => {
                const dataset = await Dataset.open();
                await dataset.pushData(testData);

                const entries = [];
                for await (const [index, item] of dataset.entries()) {
                    entries.push([index, item]);
                }

                expect(entries).toEqual([
                    [0, { id: 1, name: 'Alice' }],
                    [1, { id: 2, name: 'Bob' }],
                    [2, { id: 3, name: 'Charlie' }],
                ]);
            });

            test('entries() should respect offset option', async () => {
                const dataset = await Dataset.open();
                await dataset.pushData(testData);

                const entries = [];
                for await (const [index, item] of dataset.entries({ offset: 1 })) {
                    entries.push([index, item]);
                }

                expect(entries).toEqual([
                    [1, { id: 2, name: 'Bob' }],
                    [2, { id: 3, name: 'Charlie' }],
                ]);
            });

            test('entries() respects limit when iterating', async () => {
                const dataset = await Dataset.open();
                await dataset.pushData(testData);

                const entries = [];
                for await (const entry of dataset.entries({ limit: 2 })) {
                    entries.push(entry);
                }

                expect(entries).toHaveLength(2);
                expect(entries).toEqual([
                    [0, { id: 1, name: 'Alice' }],
                    [1, { id: 2, name: 'Bob' }],
                ]);
            });

            test('entries() respects offset when iterating', async () => {
                const dataset = await Dataset.open();
                await dataset.pushData(testData);

                const entries = [];
                for await (const entry of dataset.entries({ offset: 1 })) {
                    entries.push(entry);
                }

                expect(entries).toHaveLength(2);
                expect(entries).toEqual([
                    [1, { id: 2, name: 'Bob' }],
                    [2, { id: 3, name: 'Charlie' }],
                ]);
            });

            test('Symbol.asyncIterator should iterate over items', async () => {
                const dataset = await Dataset.open();
                await dataset.pushData(testData);

                const items = [];
                for await (const item of dataset) {
                    items.push(item);
                }

                expect(items).toEqual(testData);
            });

            test('should work with empty dataset', async () => {
                const dataset = await Dataset.open();

                const items: unknown[] = [];
                for await (const item of dataset.values()) {
                    items.push(item);
                }

                expect(items).toEqual([]);
            });

            test('await values() should return all items as a flat array', async () => {
                const dataset = await Dataset.open();
                await dataset.pushData(testData);

                const items = await dataset.values();

                expect(items).toEqual(testData);
            });

            test('await values() should respect limit', async () => {
                const dataset = await Dataset.open();
                await dataset.pushData(testData);

                const items = await dataset.values({ limit: 2 });

                expect(items).toHaveLength(2);
                expect(items).toEqual(testData.slice(0, 2));
            });

            test('await values() should respect offset', async () => {
                const dataset = await Dataset.open();
                await dataset.pushData(testData);

                const items = await dataset.values({ offset: 1 });

                expect(items).toHaveLength(2);
                expect(items).toEqual(testData.slice(1));
            });

            test('await entries() should return all entries as a flat array', async () => {
                const dataset = await Dataset.open();
                await dataset.pushData(testData);

                const entries = await dataset.entries();

                expect(entries).toEqual([
                    [0, { id: 1, name: 'Alice' }],
                    [1, { id: 2, name: 'Bob' }],
                    [2, { id: 3, name: 'Charlie' }],
                ]);
            });

            test('await entries() should respect offset', async () => {
                const dataset = await Dataset.open();
                await dataset.pushData(testData);

                const entries = await dataset.entries({ offset: 1 });

                expect(entries).toEqual([
                    [1, { id: 2, name: 'Bob' }],
                    [2, { id: 3, name: 'Charlie' }],
                ]);
            });

            test('await on empty dataset should return empty array', async () => {
                const dataset = await Dataset.open();

                const items = await dataset.values();

                expect(items).toEqual([]);
            });
        });

        describe('stats', () => {
            test('start at zero', async () => {
                const dataset = await Dataset.open();
                expect(dataset.stats).toEqual({ readCount: 0, writeCount: 0 });
            });

            test('count writes and reads per client call', async () => {
                const dataset = await Dataset.open();

                await dataset.pushData({ foo: 'bar' });
                await dataset.pushData([{ foo: 'baz' }, { foo: 'qux' }]);
                expect(dataset.stats).toEqual({ readCount: 0, writeCount: 2 });

                await dataset.getData();
                expect(dataset.stats).toEqual({ readCount: 1, writeCount: 2 });
            });

            test('snapshot is a copy, not a live reference', async () => {
                const dataset = await Dataset.open();

                const before = dataset.stats;
                await dataset.pushData({ foo: 'bar' });

                expect(before.writeCount).toBe(0);
                expect(dataset.stats.writeCount).toBe(1);
            });
        });
    });
});

describe('Dataset.purge', () => {
    test('empties the dataset but keeps it usable', async () => {
        const dataset = await Dataset.open();
        await dataset.pushData([{ n: 1 }, { n: 2 }]);

        await dataset.purge();

        await expect(dataset.getData()).resolves.toMatchObject({ items: [], total: 0 });

        await dataset.pushData({ n: 3 });
        await expect(dataset.getData()).resolves.toMatchObject({ items: [{ n: 3 }] });
    });
});
