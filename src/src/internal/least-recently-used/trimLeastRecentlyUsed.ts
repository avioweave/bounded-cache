export function trimLeastRecentlyUsed<Key, Entry>(
  entries: Map<Key, Entry>,
  limit: number
): void {
  while (entries.size > limit) {
    const oldestKey = entries.keys().next().value as Key;
    entries.delete(oldestKey);
  }
}
