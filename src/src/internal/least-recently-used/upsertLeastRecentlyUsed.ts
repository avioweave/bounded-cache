import { touchLeastRecentlyUsed } from './touchLeastRecentlyUsed';

export function upsertLeastRecentlyUsed<Key, Entry>(
  entries: Map<Key, Entry>,
  key: Key,
  createEntry: () => Entry,
  updateExisting?: (entry: Entry) => void
): Entry {
  const existing = entries.get(key);
  if (existing !== undefined) {
    if (updateExisting) {
      updateExisting(existing);
    }
    return touchLeastRecentlyUsed(entries, key, existing);
  }

  const created = createEntry();
  entries.set(key, created);
  return created;
}
