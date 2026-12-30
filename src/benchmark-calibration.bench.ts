import { bench } from 'vitest';

const entries = Array.from(
  { length: 1_024 },
  (_, index) => [`key-${index}`, index] as const
);

bench('machine calibration', () => {
  const map = new Map<string, number>();
  for (const [key, value] of entries) {
    map.set(key, value);
    map.get(key);
  }
});
