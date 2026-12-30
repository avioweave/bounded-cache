import { normalizeMaxEntries } from '../internal/least-recently-used/normalizeMaxEntries';
import { touchLeastRecentlyUsed } from '../internal/least-recently-used/touchLeastRecentlyUsed';
import { trimLeastRecentlyUsed } from '../internal/least-recently-used/trimLeastRecentlyUsed';
import { upsertLeastRecentlyUsed } from '../internal/least-recently-used/upsertLeastRecentlyUsed';
import type { BoundedCache } from '../types/BoundedCache';
import type { CacheEntry } from '../types/CacheEntry';

export function createBoundedCache<Key, Value>(
  maxEntries = 32
): BoundedCache<Key, Value> {
  const limit = normalizeMaxEntries(maxEntries);
  const entries = new Map<Key, CacheEntry<Value>>();

  const getEntry = (key: Key): CacheEntry<Value> | undefined =>
    entries.get(key);
  const touchEntry = (key: Key, entry: CacheEntry<Value>): Value =>
    touchLeastRecentlyUsed(entries, key, entry).value;
  const setEntry = (key: Key, value: Value): void => {
    upsertLeastRecentlyUsed(
      entries,
      key,
      () => ({ value }),
      (entry) => {
        entry.value = value;
      }
    );
    trimLeastRecentlyUsed(entries, limit);
  };

  return {
    clear() {
      entries.clear();
    },
    delete(key) {
      return entries.delete(key);
    },
    get(key) {
      const entry = getEntry(key);
      if (entry === undefined) {
        return undefined;
      }
      return touchEntry(key, entry);
    },
    peek(key) {
      return getEntry(key)?.value;
    },
    has(key) {
      return entries.has(key);
    },
    set(key, value) {
      setEntry(key, value);
    },
    getOrCreate(key, create) {
      const entry = getEntry(key);
      if (entry !== undefined) {
        return touchEntry(key, entry);
      }
      const value = create();
      setEntry(key, value);
      return value;
    },
    size() {
      return entries.size;
    },
  };
}
