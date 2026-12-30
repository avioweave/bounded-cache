import { bench, describe } from 'vitest';

import { createBoundedCache } from './createBoundedCache';

const keys = Array.from({ length: 1_024 }, (_, index) => `key-${index}`);

describe('createBoundedCache', () => {
  bench('set/get workload', () => {
    const cache = createBoundedCache<string, number>(512);

    for (let index = 0; index < keys.length; index += 1) {
      const key = keys[index]!;
      cache.set(key, index);
      cache.get(key);
    }
  });

  bench('getOrCreate workload', () => {
    const cache = createBoundedCache<string, number>(512);

    for (let index = 0; index < keys.length; index += 1) {
      const key = keys[index]!;
      cache.getOrCreate(key, () => index);
    }
  });
});
