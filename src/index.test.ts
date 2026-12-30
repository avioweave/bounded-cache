import { describe, expect, it } from 'vitest';

import {
  createBoundedBigIntCoordinateCache,
  createBoundedCache,
  createBoundedCoordinateCache,
  createCoordinateCache,
  getOrCreateCacheValue,
  getOrCreateMapValue,
  getOrCreateWeakMapValue,
} from './index';

describe('index exports', () => {
  it('re-exports all public helpers', () => {
    expect(typeof createBoundedCache).toBe('function');
    expect(typeof createCoordinateCache).toBe('function');
    expect(typeof createBoundedCoordinateCache).toBe('function');
    expect(typeof createBoundedBigIntCoordinateCache).toBe('function');
    expect(typeof getOrCreateCacheValue).toBe('function');
    expect(typeof getOrCreateMapValue).toBe('function');
    expect(typeof getOrCreateWeakMapValue).toBe('function');
  });
});
