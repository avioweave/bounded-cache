import type { CacheLike } from '../types/CacheLike';

/**
 * Returns the cached value for `key`, creating and storing one on a miss.
 *
 * An explicitly stored `undefined` is a hit, not a miss: `create` does not run
 * and `undefined` is returned. This matches `createBoundedCache` and the
 * coordinate caches, which key presence on an entry rather than on the value.
 *
 * A defined value costs one lookup. The `has` call is reached only when `get`
 * returned `undefined`, which is the miss path and the explicit-`undefined`
 * path.
 */
export function getOrCreateCacheValue<Key, Value>(
  cache: CacheLike<Key, Value>,
  key: Key,
  create: () => Value
): Value {
  const cached = cache.get(key);
  if (cached !== undefined || cache.has(key)) {
    return cached as Value;
  }
  const value = create();
  cache.set(key, value);
  return value;
}
