export function normalizeMaxEntries(maxEntries: number): number {
  return Number.isFinite(maxEntries) ? Math.max(1, Math.floor(maxEntries)) : 1;
}
