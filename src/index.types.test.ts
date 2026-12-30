import { describe, expectTypeOf, it } from 'vitest';

import {
  createBoundedBigIntCoordinateCache,
  createBoundedCache,
  createBoundedCoordinateCache,
  createCoordinateCache,
  getOrCreateCacheValue,
  getOrCreateMapValue,
  getOrCreateWeakMapValue,
} from './index';

describe('public types', () => {
  it('preserves bounded cache signatures', () => {
    const cache = createBoundedCache<string, number>(2);

    expectTypeOf(cache).toMatchTypeOf<{
      get: (key: string) => number | undefined;
      peek: (key: string) => number | undefined;
      getOrCreate: (key: string, create: () => number) => number;
    }>();
  });

  it('preserves numeric coordinate cache signatures', () => {
    const cache = createCoordinateCache<string>();
    const bounded = createBoundedCoordinateCache<string>(2);

    expectTypeOf(cache).toMatchTypeOf<{
      get: (x: number, y: number) => string | undefined;
      getOrCreate: (x: number, y: number, create: () => string) => string;
    }>();
    expectTypeOf(bounded).toMatchTypeOf<{
      get: (x: number, y: number) => string | undefined;
    }>();
  });

  it('preserves BigInt coordinate cache signatures', () => {
    const cache = createBoundedBigIntCoordinateCache<string>(2);

    expectTypeOf(cache).toMatchTypeOf<{
      get: (x: bigint, y: bigint) => string | undefined;
      getOrCreate: (x: bigint, y: bigint, create: () => string) => string;
    }>();
  });

  it('preserves helper signatures', () => {
    const map = new Map<string, number>();
    const weakMap = new WeakMap<object, { value: number }>();
    const cache = createBoundedCache<string, number>(2);

    expectTypeOf(
      getOrCreateMapValue(map, 'key', () => 1)
    ).toEqualTypeOf<number>();
    expectTypeOf(
      getOrCreateWeakMapValue(weakMap, {}, () => ({ value: 1 }))
    ).toEqualTypeOf<{ value: number }>();
    expectTypeOf(
      getOrCreateCacheValue(cache, 'key', () => 1)
    ).toEqualTypeOf<number>();
  });
});
