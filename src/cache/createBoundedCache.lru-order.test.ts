import { describe, expect, it } from 'vitest';

import { createBoundedCache } from './createBoundedCache';

/**
 * Cross-checks createBoundedCache against a naive reference LRU (plain array
 * tracking access order) across many randomized set/get sequences and
 * capacities. This is the eviction-correctness property test called for by
 * the audit: rather than hand-picking a handful of eviction scenarios, it
 * exercises thousands of set/get interleavings per run and asserts both
 * `has()` and `get()` agree with the reference on every step.
 */
function createReferenceLru<Key, Value>(maxEntries: number) {
  let order: Key[] = [];
  const map = new Map<Key, Value>();

  return {
    set(key: Key, value: Value): void {
      if (map.has(key)) {
        order = order.filter((existing) => existing !== key);
      }
      map.set(key, value);
      order.push(key);
      while (order.length > maxEntries) {
        const oldest = order.shift() as Key;
        map.delete(oldest);
      }
    },
    get(key: Key): Value | undefined {
      if (!map.has(key)) {
        return undefined;
      }
      order = order.filter((existing) => existing !== key);
      order.push(key);
      return map.get(key);
    },
    has(key: Key): boolean {
      return map.has(key);
    },
  };
}

function mulberry32(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('createBoundedCache eviction order (property test)', () => {
  it('matches a reference LRU across many randomized capacities and operation sequences', () => {
    const candidateKeys = Array.from({ length: 8 }, (_, index) => `k${index}`);

    for (let seed = 1; seed <= 50; seed += 1) {
      const rnd = mulberry32(seed);
      const maxEntries = 1 + Math.floor(rnd() * 5);
      const real = createBoundedCache<string, number>(maxEntries);
      const reference = createReferenceLru<string, number>(maxEntries);

      for (let step = 0; step < 100; step += 1) {
        const key = candidateKeys[Math.floor(rnd() * candidateKeys.length)] as string;

        if (rnd() < 0.5) {
          const value = Math.floor(rnd() * 1000);
          real.set(key, value);
          reference.set(key, value);
        } else {
          const actual = real.get(key);
          const expected = reference.get(key);
          expect(actual).toBe(expected);
        }

        for (const candidate of candidateKeys) {
          expect(real.has(candidate)).toBe(reference.has(candidate));
        }
      }
    }
  });
});
