import { describe, expect, it } from 'vitest';

import { normalizeMaxEntries } from './normalizeMaxEntries';
import { touchLeastRecentlyUsed } from './touchLeastRecentlyUsed';
import { trimLeastRecentlyUsed } from './trimLeastRecentlyUsed';
import { upsertLeastRecentlyUsed } from './upsertLeastRecentlyUsed';

describe('internal LRU helpers', () => {
  it('normalizes max entries to at least one whole number', () => {
    expect(normalizeMaxEntries(3.8)).toBe(3);
    expect(normalizeMaxEntries(0)).toBe(1);
    expect(normalizeMaxEntries(-10)).toBe(1);
    expect(normalizeMaxEntries(Number.NaN)).toBe(1);
    expect(normalizeMaxEntries(Number.POSITIVE_INFINITY)).toBe(1);
    expect(normalizeMaxEntries(Number.NEGATIVE_INFINITY)).toBe(1);
  });

  it('touches an entry by moving it to the most recent position', () => {
    const entries = new Map([
      ['alpha', { value: 1 }],
      ['beta', { value: 2 }],
    ]);

    const touched = touchLeastRecentlyUsed(
      entries,
      'alpha',
      entries.get('alpha')!
    );

    expect(touched).toEqual({ value: 1 });
    expect([...entries.keys()]).toEqual(['beta', 'alpha']);
  });

  it('creates entries through the shared upsert helper without an update callback', () => {
    const entries = new Map<string, { value: number }>();

    const created = upsertLeastRecentlyUsed(entries, 'alpha', () => ({
      value: 1,
    }));
    const reused = upsertLeastRecentlyUsed(entries, 'alpha', () => ({
      value: 999,
    }));

    expect(created).toBe(reused);
    expect(entries.get('alpha')).toEqual({ value: 1 });
  });

  it('updates entries through the shared upsert helper when an update callback is provided', () => {
    const entries = new Map<string, { value: number }>();

    const created = upsertLeastRecentlyUsed(entries, 'alpha', () => ({
      value: 1,
    }));
    const updated = upsertLeastRecentlyUsed(
      entries,
      'alpha',
      () => ({ value: 999 }),
      (entry) => {
        entry.value = 2;
      }
    );

    expect(created).toBe(updated);
    expect(entries.get('alpha')).toEqual({ value: 2 });
  });

  it('trims least recently used entries down to the requested limit', () => {
    const entries = new Map([
      ['alpha', 1],
      ['beta', 2],
      ['gamma', 3],
    ]);

    trimLeastRecentlyUsed(entries, 2);

    expect([...entries.keys()]).toEqual(['beta', 'gamma']);
  });

  it('trims an undefined key', () => {
    const entries = new Map<string | undefined, number>([[undefined, 1]]);

    trimLeastRecentlyUsed(entries, 0);

    expect(entries.size).toBe(0);
    expect(entries.has(undefined)).toBe(false);
  });
});
