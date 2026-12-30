import { describe, expect, it } from 'vitest';

import { createCoordinateCache } from './createCoordinateCache';

describe('createCoordinateCache', () => {
  it('stores 2d coordinate values without allocating composite string keys', () => {
    const cache = createCoordinateCache<string | undefined>();

    cache.set(4, -2, 'value');
    cache.set(4, 0, undefined);

    expect(cache.get(4, -2)).toBe('value');
    expect(cache.has(4, -2)).toBe(true);
    expect(cache.has(4, 0)).toBe(true);
    expect(cache.get(4, 0)).toBeUndefined();
    expect(cache.size()).toBe(2);
  });

  it('creates 2d coordinate values only once and clears nested rows', () => {
    const cache = createCoordinateCache<string | null>();
    let calls = 0;

    const first = cache.getOrCreate(7, 3, () => {
      calls += 1;
      return null;
    });
    const second = cache.getOrCreate(7, 3, () => {
      calls += 1;
      return 'unexpected';
    });

    expect(first).toBeNull();
    expect(second).toBeNull();
    expect(calls).toBe(1);
    expect(cache.size()).toBe(1);

    cache.clear();

    expect(cache.size()).toBe(0);
    expect(cache.has(7, 3)).toBe(false);
  });

  it('deletes the last coordinate entry in a row and prunes the empty row', () => {
    const cache = createCoordinateCache<string>();

    cache.set(2, 5, 'value');

    expect(cache.delete(2, 5)).toBe(true);
    expect(cache.delete(2, 5)).toBe(false);
    expect(cache.size()).toBe(0);
    expect(cache.has(2, 5)).toBe(false);
  });

  it('deletes a coordinate entry while leaving the row in place when other entries remain', () => {
    const cache = createCoordinateCache<string>();

    cache.set(2, 5, 'value');
    cache.set(2, 6, 'other');

    expect(cache.delete(2, 5)).toBe(true);
    expect(cache.size()).toBe(1);
    expect(cache.has(2, 5)).toBe(false);
    expect(cache.get(2, 6)).toBe('other');
  });

  it('creates a new row and updates an existing coordinate value', () => {
    const cache = createCoordinateCache<string>();

    cache.set(1, 2, 'alpha');
    cache.set(1, 2, 'beta');

    expect(cache.get(1, 2)).toBe('beta');
    expect(cache.size()).toBe(1);
  });

  it('preserves explicit undefined coordinate entries without recreating them', () => {
    const cache = createCoordinateCache<string | undefined>();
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

  it('returns false when deleting a missing coordinate', () => {
    const cache = createCoordinateCache<string>();

    expect(cache.delete(9, 9)).toBe(false);
  });

  it('returns undefined when reading a missing coordinate', () => {
    const cache = createCoordinateCache<string>();

    expect(cache.get(9, 9)).toBeUndefined();
    expect(cache.has(9, 9)).toBe(false);
  });
});
