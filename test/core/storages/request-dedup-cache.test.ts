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

    test('past its size, the oldest keys are dropped first', () => {
        const cache = new RequestDeduplicationCache(4);
        for (const n of [1, 2, 3, 4, 5]) cache.add(`k${n}`, `id${n}`);
        expect([1, 2, 3, 4, 5].map((n) => cache.get(`k${n}`))).toEqual([null, null, 'id3', 'id4', 'id5']);
    });

    test('adding a key again makes it the newest', () => {
        const cache = new RequestDeduplicationCache(4);
        for (const n of [1, 2, 3, 4, 1, 5, 6]) cache.add(`k${n}`, `id${n}`);
        expect([1, 2, 3, 4, 5, 6].map((n) => cache.get(`k${n}`))).toEqual(['id1', null, null, null, 'id5', 'id6']);
    });

    test('adding far more keys than its size stays fast', () => {
        const cache = new RequestDeduplicationCache();
        const start = performance.now();
        for (let i = 0; i < 2_000_000; i++) {
            cache.add(`https://example.com/${i}`, `id-${i}`);
            if (i % 100_000 === 0) expect(performance.now() - start).toBeLessThan(10_000);
        }
        expect(cache.get('https://example.com/1999999')).toBe('id-1999999');
        expect(cache.get('https://example.com/0')).toBeNull();
    }, 30_000);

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
