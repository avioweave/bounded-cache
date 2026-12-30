import { describe, expect, it } from 'vitest';

import { createBoundedBigIntCoordinateCache } from './createBoundedBigIntCoordinateCache';

describe('createBoundedBigIntCoordinateCache', () => {
  it('returns false when deleting a missing BigInt coordinate entry', () => {
    const cache = createBoundedBigIntCoordinateCache<string>(2);

    expect(cache.delete(9n, 9n)).toBe(false);
  });

  it('returns undefined when reading a missing BigInt coordinate entry', () => {
    const cache = createBoundedBigIntCoordinateCache<string>(2);

    expect(cache.get(9n, 9n)).toBeUndefined();
  });

  it('stores very large signed BigInt coordinates without Number packing limits', () => {
    const cache = createBoundedBigIntCoordinateCache<string>(2);
    const x = 20_037_509n;
    const y = -20_037_509n;

    cache.set(x, y, 'value');

    expect(cache.get(x, y)).toBe('value');
    expect(cache.get(x, y)).toBe('value');
    expect(cache.has(x, y)).toBe(true);
  });

  it('evicts the least recently used BigInt coordinate entry when bounded', () => {
    const cache = createBoundedBigIntCoordinateCache<string>(2);

    cache.set(1n, 1n, 'alpha');
    cache.set(2n, 2n, 'beta');
    expect(cache.get(1n, 1n)).toBe('alpha');
    cache.set(3n, 3n, 'gamma');

    expect(cache.has(1n, 1n)).toBe(true);
    expect(cache.has(2n, 2n)).toBe(false);
    expect(cache.has(3n, 3n)).toBe(true);
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'keeps a finite bound for a non-finite max of %s',
    (maxEntries) => {
      const cache = createBoundedBigIntCoordinateCache<string>(maxEntries);

      cache.set(1n, 1n, 'alpha');
      cache.set(2n, 2n, 'beta');

      expect(cache.size()).toBe(1);
      expect(cache.has(1n, 1n)).toBe(false);
      expect(cache.has(2n, 2n)).toBe(true);
    }
  );

  it('does not recreate explicit undefined BigInt coordinate entries', () => {
    const cache = createBoundedBigIntCoordinateCache<string | undefined>(2);
    let calls = 0;

    const first = cache.getOrCreate(5n, -7n, () => {
      calls += 1;
      return undefined;
    });
    const second = cache.getOrCreate(5n, -7n, () => {
      calls += 1;
      return 'unexpected';
    });

    expect(first).toBeUndefined();
    expect(second).toBeUndefined();
    expect(cache.has(5n, -7n)).toBe(true);
    expect(calls).toBe(1);
  });

  it('creates a missing BigInt coordinate entry through getOrCreate', () => {
    const cache = createBoundedBigIntCoordinateCache<string>(2);
    let calls = 0;

    const value = cache.getOrCreate(4n, 6n, () => {
      calls += 1;
      return 'value';
    });

    expect(value).toBe('value');
    expect(cache.get(4n, 6n)).toBe('value');
    expect(calls).toBe(1);
  });

  it('updates recency when reusing an existing BigInt coordinate entry', () => {
    const cache = createBoundedBigIntCoordinateCache<string>(2);

    cache.set(1n, 1n, 'alpha');
    cache.set(2n, 2n, 'beta');
    expect(cache.getOrCreate(1n, 1n, () => 'unexpected')).toBe('alpha');
    cache.set(3n, 3n, 'gamma');

    expect(cache.has(1n, 1n)).toBe(true);
    expect(cache.has(2n, 2n)).toBe(false);
    expect(cache.has(3n, 3n)).toBe(true);
  });

  it('updates an existing BigInt coordinate entry in place', () => {
    const cache = createBoundedBigIntCoordinateCache<string>(2);

    cache.set(9_000_000_000n, 4n, 'alpha');
    cache.set(9_000_000_000n, 4n, 'beta');

    expect(cache.get(9_000_000_000n, 4n)).toBe('beta');
    expect(cache.size()).toBe(1);
  });

  it('deletes an existing BigInt coordinate entry and prunes an empty row', () => {
    const cache = createBoundedBigIntCoordinateCache<string>(3);

    cache.set(1n, 1n, 'alpha');
    cache.set(1n, 2n, 'beta');
    cache.set(2n, 1n, 'gamma');

    expect(cache.delete(1n, 2n)).toBe(true);
    expect(cache.has(1n, 2n)).toBe(false);
    expect(cache.size()).toBe(2);
    expect(cache.delete(2n, 1n)).toBe(true);
    expect(cache.has(2n, 1n)).toBe(false);
    expect(cache.size()).toBe(1);
  });

  it('clears all BigInt coordinate entries', () => {
    const cache = createBoundedBigIntCoordinateCache<string>(2);

    cache.set(1n, 1n, 'alpha');
    cache.set(2n, 2n, 'beta');
    cache.clear();

    expect(cache.size()).toBe(0);
    expect(cache.has(1n, 1n)).toBe(false);
    expect(cache.get(2n, 2n)).toBeUndefined();
  });

  it('keeps a row sibling reachable after deleting one BigInt coordinate entry', () => {
    const cache = createBoundedBigIntCoordinateCache<string>(8);

    cache.set(5n, 1n, 'alpha');
    cache.set(5n, 2n, 'beta');

    expect(cache.delete(5n, 1n)).toBe(true);
    expect(cache.size()).toBe(1);
    expect(cache.has(5n, 2n)).toBe(true);
    expect(cache.get(5n, 2n)).toBe('beta');
  });

  it('keeps a row sibling reachable after evicting the oldest BigInt coordinate entry', () => {
    const cache = createBoundedBigIntCoordinateCache<string>(2);

    cache.set(5n, 1n, 'alpha');
    cache.set(5n, 2n, 'beta');
    cache.set(9n, 9n, 'gamma');

    expect(cache.size()).toBe(2);
    expect(cache.has(5n, 1n)).toBe(false);
    expect(cache.get(5n, 2n)).toBe('beta');
    expect(cache.get(9n, 9n)).toBe('gamma');
  });

  it('keeps only one entry when maxEntries is zero', () => {
    const cache = createBoundedBigIntCoordinateCache<string>(0);

    cache.set(1n, 1n, 'alpha');
    cache.set(2n, 2n, 'beta');

    expect(cache.size()).toBe(1);
    expect(cache.has(1n, 1n)).toBe(false);
    expect(cache.has(2n, 2n)).toBe(true);
  });
});
