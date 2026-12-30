import type { CacheEntry } from '../types/CacheEntry';
import type { CoordinateCache } from '../types/CoordinateCache';

export function createCoordinateCache<Value>(): CoordinateCache<Value> {
  const rows = new Map<number, Map<number, CacheEntry<Value>>>();
  let entryCount = 0;

  const getRow = (x: number): Map<number, CacheEntry<Value>> | undefined =>
    rows.get(x);
  const getOrCreateRow = (x: number): Map<number, CacheEntry<Value>> => {
    const existingRow = rows.get(x);
    if (existingRow !== undefined) {
      return existingRow;
    }
    const createdRow = new Map<number, CacheEntry<Value>>();
    rows.set(x, createdRow);
    return createdRow;
  };
  const getEntry = (x: number, y: number): CacheEntry<Value> | undefined =>
    getRow(x)?.get(y);
  const setEntry = (x: number, y: number, value: Value): void => {
    const row = getOrCreateRow(x);
    const entry = row.get(y);

    if (entry === undefined) {
      entryCount += 1;
      row.set(y, { value });
      return;
    }

    entry.value = value;
  };

  return {
    clear() {
      rows.clear();
      entryCount = 0;
    },
    delete(x, y) {
      const row = getRow(x);
      if (!row?.delete(y)) {
        return false;
      }

      entryCount -= 1;
      if (row.size === 0) {
        rows.delete(x);
      }
      return true;
    },
    get(x, y) {
      return getEntry(x, y)?.value;
    },
    has(x, y) {
      return getEntry(x, y) !== undefined;
    },
    set(x, y, value) {
      setEntry(x, y, value);
    },
    getOrCreate(x, y, create) {
      const entry = getEntry(x, y);
      if (entry !== undefined) {
        return entry.value;
      }
      const value = create();
      setEntry(x, y, value);
      return value;
    },
    size() {
      return entryCount;
    },
  };
}
