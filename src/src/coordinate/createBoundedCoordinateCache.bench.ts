import { bench, describe } from 'vitest';

import { createBoundedCoordinateCache } from './createBoundedCoordinateCache';

const coordinates = Array.from({ length: 1_024 }, (_, index) => ({
  x: index % 64,
  y: Math.floor(index / 64),
}));

describe('createBoundedCoordinateCache', () => {
  bench('set/get workload', () => {
    const cache = createBoundedCoordinateCache<number>(512);

    for (let index = 0; index < coordinates.length; index += 1) {
      const { x, y } = coordinates[index]!;
      cache.set(x, y, index);
      cache.get(x, y);
    }
  });

  bench('getOrCreate workload', () => {
    const cache = createBoundedCoordinateCache<number>(512);

    for (let index = 0; index < coordinates.length; index += 1) {
      const { x, y } = coordinates[index]!;
      cache.getOrCreate(x, y, () => index);
    }
  });
});
