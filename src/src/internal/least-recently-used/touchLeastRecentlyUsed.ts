export function touchLeastRecentlyUsed<Key, Entry>(
  entries: Map<Key, Entry>,
  key: Key,
  entry: Entry
): Entry {
  entries.delete(key);
  entries.set(key, entry);
  return entry;
}
