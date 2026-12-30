import type { CacheLike } from './CacheLike';

export type BoundedCache<Key, Value> = CacheLike<Key, Value> & {
  peek(key: Key): Value | undefined;
  getOrCreate(key: Key, create: () => Value): Value;
  size(): number;
};
