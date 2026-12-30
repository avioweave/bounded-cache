import { bench, describe } from 'vitest';

import { createBoundedBigIntCoordinateCache } from './createBoundedBigIntCoordinateCache';

const coordinates = Array.from({ length: 1_024 }, (_, index) => ({
  x: BigInt(index),
  y: BigInt(index * -3),
}));

describe('createBoundedBigIntCoordinateCache', () => {
  bench('set/get workload', () => {
    const cache = createBoundedBigIntCoordinateCache<number>(512);

    for (let index = 0; index < coordinates.length; index += 1) {
      const { x, y } = coordinates[index]!;
      cache.set(x, y, index);
      cache.get(x, y);
    }
  });

  bench('getOrCreate workload', () => {
    const cache = createBoundedBigIntCoordinateCache<number>(512);

    for (let index = 0; index < coordinates.length; index += 1) {
      const { x, y } = coordinates[index]!;
      cache.getOrCreate(x, y, () => index);
    }
  });
});
