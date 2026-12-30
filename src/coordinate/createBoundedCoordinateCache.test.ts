import { describe, expect, it } from 'vitest';

import { createBoundedCoordinateCache } from './createBoundedCoordinateCache';

describe('createBoundedCoordinateCache', () => {
  it('returns false when deleting a missing bounded coordinate entry', () => {
    const cache = createBoundedCoordinateCache<string>(2);

    expect(cache.delete(9, 9)).toBe(false);
  });

  it('returns undefined when reading a missing bounded coordinate entry', () => {
    const cache = createBoundedCoordinateCache<string>(2);

    expect(cache.get(9, 9)).toBeUndefined();
  });

  it('evicts the least recently used coordinate entry when bounded', () => {
    const cache = createBoundedCoordinateCache<string>(2);

    cache.set(1, 1, 'alpha');
    cache.set(2, 2, 'beta');
    expect(cache.get(1, 1)).toBe('alpha');
    cache.set(3, 3, 'gamma');

    expect(cache.has(1, 1)).toBe(true);
    expect(cache.has(2, 2)).toBe(false);
    expect(cache.has(3, 3)).toBe(true);
  });

  it('updates an existing bounded coordinate entry in place', () => {
    const cache = createBoundedCoordinateCache<string>(2);

    cache.set(1, 1, 'alpha');
    cache.set(1, 1, 'beta');

    expect(cache.get(1, 1)).toBe('beta');
    expect(cache.size()).toBe(1);
  });

  it('clears all bounded coordinate entries', () => {
    const cache = createBoundedCoordinateCache<string>(2);

    cache.set(1, 1, 'alpha');
    cache.set(2, 2, 'beta');
    cache.clear();

    expect(cache.size()).toBe(0);
    expect(cache.has(1, 1)).toBe(false);
    expect(cache.get(2, 2)).toBeUndefined();
  });

  it('keeps only one entry when maxEntries is zero', () => {
    const cache = createBoundedCoordinateCache<string>(0);

    cache.set(1, 1, 'alpha');
    cache.set(2, 2, 'beta');

    expect(cache.size()).toBe(1);
    expect(cache.has(1, 1)).toBe(false);
    expect(cache.has(2, 2)).toBe(true);
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'keeps a finite bound for a non-finite max of %s',
    (maxEntries) => {
      const cache = createBoundedCoordinateCache<string>(maxEntries);

      cache.set(1, 1, 'alpha');
      cache.set(2, 2, 'beta');

      expect(cache.size()).toBe(1);
      expect(cache.has(1, 1)).toBe(false);
      expect(cache.has(2, 2)).toBe(true);
    }
  );

  it('does not recreate explicit undefined bounded coordinate entries', () => {
    const cache = createBoundedCoordinateCache<string | undefined>(2);
    let calls = 0;

    const first = cache.getOrCreate(2, 5, () => {
      calls += 1;
      return undefined;
    });
    const second = cache.getOrCreate(2, 5, () => {
      calls += 1;
      return 'unexpected';
    });

    expect(first).toBeUndefined();
    expect(second).toBeUndefined();
    expect(cache.has(2, 5)).toBe(true);
    expect(calls).toBe(1);
  });

  it('creates a missing bounded coordinate entry through getOrCreate', () => {
    const cache = createBoundedCoordinateCache<string>(2);
    let calls = 0;

    const value = cache.getOrCreate(4, 6, () => {
      calls += 1;
      return 'value';
    });

    expect(value).toBe('value');
    expect(cache.get(4, 6)).toBe('value');
    expect(calls).toBe(1);
  });

  it('preserves coordinate metadata when updating an existing bounded entry', () => {
    const cache = createBoundedCoordinateCache<string>(2);

    cache.set(1, 2, 'alpha');
    cache.set(1, 2, 'beta');
    cache.set(3, 4, 'gamma');
    cache.set(5, 6, 'delta');

    expect(cache.has(1, 2)).toBe(false);
    expect(cache.get(3, 4)).toBe('gamma');
    expect(cache.get(5, 6)).toBe('delta');
  });

  it('separates two live bounded entries that share an x', () => {
    const cache = createBoundedCoordinateCache<string>(8);

    cache.set(4, 1, 'alpha');
    cache.set(4, 2, 'beta');

    expect(cache.size()).toBe(2);
    expect(cache.get(4, 1)).toBe('alpha');
    expect(cache.get(4, 2)).toBe('beta');
  });

  it('counts bounded entries sharing an x separately against the limit', () => {
    const cache = createBoundedCoordinateCache<string>(2);

    cache.set(4, 1, 'alpha');
    cache.set(4, 2, 'beta');
    cache.set(4, 3, 'gamma');

    expect(cache.size()).toBe(2);
    expect(cache.has(4, 1)).toBe(false);
    expect(cache.get(4, 2)).toBe('beta');
    expect(cache.get(4, 3)).toBe('gamma');
  });

  it('keeps fractional coordinates distinct from packed integer coordinates', () => {
    const cache = createBoundedCoordinateCache<string>(2);

    cache.set(0, 2_147_483_648, 'integer');
    cache.set(0.5, 0, 'fractional');

    expect(cache.size()).toBe(2);
    expect(cache.get(0, 2_147_483_648)).toBe('integer');
    expect(cache.get(0.5, 0)).toBe('fractional');
  });

  it('keeps large integer coordinates with different y values distinct', () => {
    const cache = createBoundedCoordinateCache<string>(2);
    const x = 2_097_152;

    cache.set(x, 0, 'zero');
    cache.set(x, 1, 'one');

    expect(cache.size()).toBe(2);
    expect(cache.get(x, 0)).toBe('zero');
    expect(cache.get(x, 1)).toBe('one');
  });

  it('updates recency when reusing an existing coordinate entry', () => {
    const cache = createBoundedCoordinateCache<string>(2);

    cache.set(1, 1, 'alpha');
    cache.set(2, 2, 'beta');
    expect(cache.getOrCreate(1, 1, () => 'unexpected')).toBe('alpha');
    cache.set(3, 3, 'gamma');

    expect(cache.has(1, 1)).toBe(true);
    expect(cache.has(2, 2)).toBe(false);
  });

  it('prunes empty rows after deleting an entry', () => {
    const cache = createBoundedCoordinateCache<string>(3);

    cache.set(1, 1, 'alpha');
    cache.set(1, 2, 'beta');
    cache.set(2, 1, 'gamma');

    expect(cache.delete(1, 2)).toBe(true);
    expect(cache.delete(2, 1)).toBe(true);
    expect(cache.size()).toBe(1);
    expect(cache.has(1, 1)).toBe(true);
  });

  it('keeps a row sibling reachable after evicting the oldest entry', () => {
    const cache = createBoundedCoordinateCache<string>(2);

    cache.set(5, 1, 'alpha');
    cache.set(5, 2, 'beta');
    cache.set(9, 9, 'gamma');

    expect(cache.has(5, 1)).toBe(false);
    expect(cache.get(5, 2)).toBe('beta');
    expect(cache.get(9, 9)).toBe('gamma');
  });
});
