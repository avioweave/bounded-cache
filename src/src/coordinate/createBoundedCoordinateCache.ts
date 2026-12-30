import { normalizeMaxEntries } from '../internal/least-recently-used/normalizeMaxEntries';
import type { CoordinateCache } from '../types/CoordinateCache';

type CoordinateEntry<Value> = {
  x: number;
  y: number;
  value: Value;
  older: CoordinateEntry<Value> | undefined;
  newer: CoordinateEntry<Value> | undefined;
};

export function createBoundedCoordinateCache<Value>(
  maxEntries = 32
): CoordinateCache<Value> {
  const limit = normalizeMaxEntries(maxEntries);
  const rows = new Map<number, Map<number, CoordinateEntry<Value>>>();
  let entryCount = 0;
  let oldestEntry: CoordinateEntry<Value> | undefined;
  let newestEntry: CoordinateEntry<Value> | undefined;

  const getRow = (x: number): Map<number, CoordinateEntry<Value>> | undefined =>
    rows.get(x);
  const getEntry = (x: number, y: number): CoordinateEntry<Value> | undefined =>
    getRow(x)?.get(y);
  const getOrCreateRow = (x: number): Map<number, CoordinateEntry<Value>> => {
    const existingRow = rows.get(x);
    if (existingRow !== undefined) {
      return existingRow;
    }

    const createdRow = new Map<number, CoordinateEntry<Value>>();
    rows.set(x, createdRow);
    return createdRow;
  };
  const unlinkEntry = (entry: CoordinateEntry<Value>): void => {
    if (entry.older) {
      entry.older.newer = entry.newer;
    } else {
      oldestEntry = entry.newer;
    }

    if (entry.newer) {
      entry.newer.older = entry.older;
    } else {
      newestEntry = entry.older;
    }

    entry.older = undefined;
    entry.newer = undefined;
  };
  const linkAsNewest = (entry: CoordinateEntry<Value>): void => {
    entry.older = newestEntry;
    entry.newer = undefined;

    if (newestEntry) {
      newestEntry.newer = entry;
    } else {
      oldestEntry = entry;
    }

    newestEntry = entry;
  };
  const touchEntry = (entry: CoordinateEntry<Value>): Value => {
    if (entry !== newestEntry) {
      unlinkEntry(entry);
      linkAsNewest(entry);
    }
    return entry.value;
  };
  const pruneOldestEntry = (): void => {
    if (entryCount <= limit || oldestEntry === undefined) {
      return;
    }

    const entryToRemove = oldestEntry;
    unlinkEntry(entryToRemove);
    const row = rows.get(entryToRemove.x);
    row?.delete(entryToRemove.y);
    if (row?.size === 0) {
      rows.delete(entryToRemove.x);
    }
    entryCount -= 1;
  };
  const setEntry = (x: number, y: number, value: Value): void => {
    const existingEntry = getEntry(x, y);
    if (existingEntry !== undefined) {
      existingEntry.value = value;
      touchEntry(existingEntry);
      return;
    }

    const createdEntry: CoordinateEntry<Value> = {
      x,
      y,
      value,
      older: undefined,
      newer: undefined,
    };
    getOrCreateRow(x).set(y, createdEntry);
    linkAsNewest(createdEntry);
    entryCount += 1;
    pruneOldestEntry();
  };
  const deleteEntry = (x: number, y: number): boolean => {
    const row = getRow(x);
    const entry = row?.get(y);
    if (entry === undefined) {
      return false;
    }

    unlinkEntry(entry);
    row?.delete(y);
    if (row?.size === 0) {
      rows.delete(x);
    }
    entryCount -= 1;
    return true;
  };

  return {
    clear() {
      rows.clear();
      entryCount = 0;
      oldestEntry = undefined;
      newestEntry = undefined;
    },
    delete(x, y) {
      return deleteEntry(x, y);
    },
    get(x, y) {
      const entry = getEntry(x, y);
      if (entry === undefined) {
        return undefined;
      }
      return touchEntry(entry);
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
        return touchEntry(entry);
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
