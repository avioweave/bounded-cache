import { describe, expect, it } from 'vitest';

import type { CacheLike } from '../types/CacheLike';
import { getOrCreateCacheValue } from './getOrCreateCacheValue';
import { getOrCreateMapValue } from './getOrCreateMapValue';
import { getOrCreateWeakMapValue } from './getOrCreateWeakMapValue';

type Lookups = { get: number; has: number };

class CountingMap<Key, Value> extends Map<Key, Value> {
  readonly lookups: Lookups = { get: 0, has: 0 };

  override get(key: Key): Value | undefined {
    this.lookups.get += 1;
    return super.get(key);
  }

  override has(key: Key): boolean {
    this.lookups.has += 1;
    return super.has(key);
  }
}

class CountingWeakMap<Key extends WeakKey, Value> extends WeakMap<Key, Value> {
  readonly lookups: Lookups = { get: 0, has: 0 };

  override get(key: Key): Value | undefined {
    this.lookups.get += 1;
    return super.get(key);
  }

  override has(key: Key): boolean {
    this.lookups.has += 1;
    return super.has(key);
  }
}

function createCountingCache<Key, Value>(): CacheLike<Key, Value> & {
  lookups: Lookups;
} {
  const entries = new Map<Key, Value>();
  const lookups: Lookups = { get: 0, has: 0 };

  return {
    lookups,
    clear: () => entries.clear(),
    delete: (key) => entries.delete(key),
    get(key) {
      lookups.get += 1;
      return entries.get(key);
    },
    has(key) {
      lookups.has += 1;
      return entries.has(key);
    },
    set(key, value) {
      entries.set(key, value);
    },
  };
}

describe('get-or-create helpers', () => {
  it('reuses defined map values without a separate has lookup', () => {
    const cache = new CountingMap<string, number>();
    let calls = 0;

    const first = getOrCreateMapValue(cache, 'alpha', () => {
      calls += 1;
      return 42;
    });
    cache.lookups.get = 0;
    cache.lookups.has = 0;
    const second = getOrCreateMapValue(cache, 'alpha', () => {
      calls += 1;
      return 7;
    });

    expect(first).toBe(42);
    expect(second).toBe(42);
    expect(calls).toBe(1);
    expect(cache.lookups).toEqual({ get: 1, has: 0 });
  });

  it('reuses defined weak map values without a separate presence check', () => {
    const cache = new CountingWeakMap<object, { value: number }>();
    const key = {};
    let calls = 0;

    const first = getOrCreateWeakMapValue(cache, key, () => {
      calls += 1;
      return { value: 42 };
    });
    cache.lookups.get = 0;
    cache.lookups.has = 0;
    const second = getOrCreateWeakMapValue(cache, key, () => {
      calls += 1;
      return { value: 7 };
    });

    expect(first).toEqual({ value: 42 });
    expect(second).toBe(first);
    expect(calls).toBe(1);
    expect(cache.lookups).toEqual({ get: 1, has: 0 });
  });

  it('reuses defined cache values without a separate has lookup', () => {
    const cache = createCountingCache<string, number>();
    let calls = 0;

    const first = getOrCreateCacheValue(cache, 'alpha', () => {
      calls += 1;
      return 42;
    });
    cache.lookups.get = 0;
    cache.lookups.has = 0;
    const second = getOrCreateCacheValue(cache, 'alpha', () => {
      calls += 1;
      return 7;
    });

    expect(first).toBe(42);
    expect(second).toBe(42);
    expect(calls).toBe(1);
    expect(cache.lookups).toEqual({ get: 1, has: 0 });
  });

  it('does not recreate an explicit undefined map value', () => {
    const cache = new CountingMap<string, number | undefined>();
    cache.set('alpha', undefined);
    let calls = 0;

    const value = getOrCreateMapValue(cache, 'alpha', () => {
      calls += 1;
      return 42;
    });

    expect(value).toBeUndefined();
    expect(calls).toBe(0);
    expect(cache.get('alpha')).toBeUndefined();
    expect(cache.size).toBe(1);
  });

  it('does not recreate an explicit undefined weak map value', () => {
    const cache = new CountingWeakMap<object, { value: number } | undefined>();
    const key = {};
    cache.set(key, undefined);
    let calls = 0;

    const value = getOrCreateWeakMapValue(cache, key, () => {
      calls += 1;
      return { value: 42 };
    });

    expect(value).toBeUndefined();
    expect(calls).toBe(0);
    expect(cache.has(key)).toBe(true);
  });

  it('does not recreate an explicit undefined cache value', () => {
    const cache = createCountingCache<string, number | undefined>();
    cache.set('alpha', undefined);
    let calls = 0;

    const value = getOrCreateCacheValue(cache, 'alpha', () => {
      calls += 1;
      return 42;
    });

    expect(value).toBeUndefined();
    expect(calls).toBe(0);
    expect(cache.has('alpha')).toBe(true);
  });

  it('creates and stores an undefined value returned on a miss', () => {
    const cache = new CountingMap<string, number | undefined>();
    let calls = 0;
    const create = (): number | undefined => {
      calls += 1;
      return undefined;
    };

    const first = getOrCreateMapValue(cache, 'alpha', create);
    const second = getOrCreateMapValue(cache, 'alpha', create);

    expect(first).toBeUndefined();
    expect(second).toBeUndefined();
    expect(calls).toBe(1);
    expect(cache.size).toBe(1);
  });

  it('creates on a miss and pays the presence check only then', () => {
    const cache = new CountingMap<string, number>();
    let calls = 0;

    const value = getOrCreateMapValue(cache, 'alpha', () => {
      calls += 1;
      return 42;
    });

    expect(value).toBe(42);
    expect(calls).toBe(1);
    expect(cache.lookups).toEqual({ get: 1, has: 1 });
  });
});
