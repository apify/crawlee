import { RequestDeduplicationCache } from '../../../packages/core/src/storages/request-dedup-cache.js';

describe('RequestDeduplicationCache', () => {
    test('a hit returns the request id it was given', () => {
        const cache = new RequestDeduplicationCache(10);
        cache.add('https://example.com/a', 'id-a');
        expect(cache.get('https://example.com/a')).toBe('id-a');
    });

    test('a key it was never given is a miss', () => {
        const cache = new RequestDeduplicationCache(10);
        cache.add('https://example.com/a', 'id-a');
        expect(cache.get('https://example.com/b')).toBeNull();
    });

    test('keys that would collide in a small table are all kept', () => {
        const cache = new RequestDeduplicationCache(3);
        cache.add('k1', 'id1');
        cache.add('k2', 'id2');
        cache.add('k3', 'id3');
        expect([cache.get('k1'), cache.get('k2'), cache.get('k3')]).toEqual(['id1', 'id2', 'id3']);
    });

    test('past its size, the oldest key is dropped first', () => {
        const cache = new RequestDeduplicationCache(3);
        cache.add('k1', 'id1');
        cache.add('k2', 'id2');
        cache.add('k3', 'id3');
        cache.add('k4', 'id4');
        expect([cache.get('k1'), cache.get('k2'), cache.get('k3'), cache.get('k4')]).toEqual([
            null,
            'id2',
            'id3',
            'id4',
        ]);
    });

    test('adding a key again makes it the newest', () => {
        const cache = new RequestDeduplicationCache(3);
        cache.add('k1', 'id1');
        cache.add('k2', 'id2');
        cache.add('k3', 'id3');
        cache.add('k1', 'id1');
        cache.add('k4', 'id4');
        expect([cache.get('k1'), cache.get('k2'), cache.get('k3'), cache.get('k4')]).toEqual([
            'id1',
            null,
            'id3',
            'id4',
        ]);
    });

    test('clear forgets every key, and it is usable again after', () => {
        const cache = new RequestDeduplicationCache(3);
        cache.add('k1', 'id1');
        cache.add('k2', 'id2');
        cache.clear();
        expect([cache.get('k1'), cache.get('k2')]).toEqual([null, null]);
        cache.add('k3', 'id3');
        expect(cache.get('k3')).toBe('id3');
    });
});
