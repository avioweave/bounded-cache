import { bench, describe } from 'vitest';

import { createCoordinateCache } from './createCoordinateCache';

const coordinates = Array.from({ length: 1_024 }, (_, index) => ({
  x: index % 64,
  y: Math.floor(index / 64),
}));

describe('createCoordinateCache', () => {
  bench('set/get workload', () => {
    const cache = createCoordinateCache<number>();

    for (let index = 0; index < coordinates.length; index += 1) {
      const { x, y } = coordinates[index]!;
      cache.set(x, y, index);
      cache.get(x, y);
    }
  });

  bench('getOrCreate workload', () => {
    const cache = createCoordinateCache<number>();

    for (let index = 0; index < coordinates.length; index += 1) {
      const { x, y } = coordinates[index]!;
      cache.getOrCreate(x, y, () => index);
    }
  });
});
