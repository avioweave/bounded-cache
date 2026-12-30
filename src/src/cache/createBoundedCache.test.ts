import { describe, expect, it } from 'vitest';

import { createBoundedCache } from './createBoundedCache';
import { getOrCreateCacheValue } from './getOrCreateCacheValue';

describe('createBoundedCache', () => {
  it('stores and retrieves values while tracking presence separately from null values', () => {
    const cache = createBoundedCache<string, string | null>(2);

    cache.set('alpha', null);

    expect(cache.has('alpha')).toBe(true);
    expect(cache.get('alpha')).toBeNull();
  });

  it('stores explicit undefined values without treating them as missing', () => {
    const cache = createBoundedCache<string, string | undefined>(2);

    cache.set('alpha', undefined);

    expect(cache.has('alpha')).toBe(true);
    expect(cache.peek('alpha')).toBeUndefined();
    expect(cache.get('alpha')).toBeUndefined();
  });

  it('evicts the least recently used key when over capacity', () => {
    const cache = createBoundedCache<string, number>(2);

    cache.set('alpha', 1);
    cache.set('beta', 2);
    expect(cache.get('alpha')).toBe(1);
    cache.set('gamma', 3);

    expect(cache.has('alpha')).toBe(true);
    expect(cache.has('gamma')).toBe(true);
    expect(cache.has('beta')).toBe(false);
  });

  it('clears all entries', () => {
    const cache = createBoundedCache<string, number>(2);

    cache.set('alpha', 1);
    cache.set('beta', 2);
    cache.clear();

    expect(cache.size()).toBe(0);
    expect(cache.has('alpha')).toBe(false);
    expect(cache.get('beta')).toBeUndefined();
  });

  it('deletes bounded cache entries explicitly', () => {
    const cache = createBoundedCache<string, number>(2);

    cache.set('alpha', 1);

    expect(cache.delete('alpha')).toBe(true);
    expect(cache.delete('alpha')).toBe(false);
    expect(cache.has('alpha')).toBe(false);
  });

  it('ignores delete when the cache is empty', () => {
    const cache = createBoundedCache<string, number>(2);

    expect(cache.delete('missing')).toBe(false);
  });

  it('returns undefined when getting a missing entry', () => {
    const cache = createBoundedCache<string, number>(2);

    expect(cache.get('missing')).toBeUndefined();
  });

  it('peeks without updating recency', () => {
    const cache = createBoundedCache<string, number>(2);

    cache.set('alpha', 1);
    cache.set('beta', 2);
    expect(cache.peek('alpha')).toBe(1);
    cache.set('gamma', 3);

    expect(cache.has('alpha')).toBe(false);
    expect(cache.has('beta')).toBe(true);
    expect(cache.has('gamma')).toBe(true);
  });

  it('keeps the first inserted key when a zero or negative max is provided', () => {
    const cache = createBoundedCache<string, number>(0);

    cache.set('alpha', 1);
    cache.set('beta', 2);

    expect(cache.size()).toBe(1);
    expect(cache.has('alpha')).toBe(false);
    expect(cache.has('beta')).toBe(true);
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'keeps a finite bound for a non-finite max of %s',
    (maxEntries) => {
      const cache = createBoundedCache<string, number>(maxEntries);

      cache.set('alpha', 1);
      cache.set('beta', 2);

      expect(cache.size()).toBe(1);
      expect(cache.has('alpha')).toBe(false);
      expect(cache.has('beta')).toBe(true);
    }
  );

  it('evicts an undefined key when it is the least recently used entry', () => {
    const cache = createBoundedCache<string | undefined, number>(1);

    cache.set(undefined, 1);
    cache.set('newest', 2);

    expect(cache.size()).toBe(1);
    expect(cache.has(undefined)).toBe(false);
    expect(cache.get('newest')).toBe(2);
  });

  it('creates values only once through getOrCreate and preserves null entries', () => {
    const cache = createBoundedCache<string, string | null>(2);
    let calls = 0;

    const first = cache.getOrCreate('alpha', () => {
      calls += 1;
      return null;
    });
    const second = cache.getOrCreate('alpha', () => {
      calls += 1;
      return 'unexpected';
    });

    expect(first).toBeNull();
    expect(second).toBeNull();
    expect(cache.has('alpha')).toBe(true);
    expect(calls).toBe(1);
  });

  it('does not recreate explicit undefined entries through getOrCreate', () => {
    const cache = createBoundedCache<string, string | undefined>(2);
    let calls = 0;

    const first = cache.getOrCreate('alpha', () => {
      calls += 1;
      return undefined;
    });
    const second = cache.getOrCreate('alpha', () => {
      calls += 1;
      return 'unexpected';
    });

    expect(first).toBeUndefined();
    expect(second).toBeUndefined();
    expect(cache.has('alpha')).toBe(true);
    expect(calls).toBe(1);
  });

  it('reuses an existing entry and updates recency through getOrCreate', () => {
    const cache = createBoundedCache<string, number>(2);
    let calls = 0;

    cache.set('alpha', 1);
    cache.set('beta', 2);
    const value = cache.getOrCreate('alpha', () => {
      calls += 1;
      return 99;
    });
    cache.set('gamma', 3);

    expect(value).toBe(1);
    expect(calls).toBe(0);
    expect(cache.has('alpha')).toBe(true);
    expect(cache.has('beta')).toBe(false);
  });

  it('creates a missing entry through getOrCreate', () => {
    const cache = createBoundedCache<string, number>(2);
    let calls = 0;

    const value = cache.getOrCreate('alpha', () => {
      calls += 1;
      return 5;
    });

    expect(value).toBe(5);
    expect(cache.get('alpha')).toBe(5);
    expect(calls).toBe(1);
  });

  it('updates an existing entry through set without replacing the object record', () => {
    const cache = createBoundedCache<string, number>(2);

    cache.set('alpha', 1);
    cache.set('alpha', 2);

    expect(cache.peek('alpha')).toBe(2);
    expect(cache.size()).toBe(1);
  });

  it('reuses defined cache-like values without a separate presence check', () => {
    const cache = createBoundedCache<string, string>(2);
    let calls = 0;

    const first = getOrCreateCacheValue(cache, 'alpha', () => {
      calls += 1;
      return 'value';
    });
    const second = getOrCreateCacheValue(cache, 'alpha', () => {
      calls += 1;
      return 'other';
    });

    expect(first).toBe('value');
    expect(second).toBe('value');
    expect(calls).toBe(1);
  });
});
