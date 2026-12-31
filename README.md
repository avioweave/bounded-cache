# AvioWeave Bounded Cache

<img src="icon.svg" width="72" height="72" alt="icon" align="right">

Zero-dependency, zero-config bounded LRU caches: a generic `createBoundedCache`,
plus coordinate-keyed variants (`createCoordinateCache`,
`createBoundedCoordinateCache`, `createBoundedBigIntCoordinateCache`) for the
"cache a value per (x, y) tile/chunk" pattern that shows up across procedural
and geospatial content. Also includes small `getOrCreate*` helpers for `Map`
and `WeakMap`.

Capacity is always finite: fractional capacities round down, and zero,
negative, or non-finite (`NaN`, `Infinity`, `-Infinity`) values fall back to a
capacity of one — so a misconfigured cache degrades instead of growing
unbounded or throwing.

Part of the [AvioWeave](https://github.com/avioweave) family.

## Install

```sh
npm install @avioweave/bounded-cache
```

## Usage

### `createBoundedCache` — generic key/value LRU

Evicts the least recently used entry once `maxEntries` is exceeded. `get`
counts as a touch (refreshes recency); `peek` does not.

```ts
import { createBoundedCache } from '@avioweave/bounded-cache';

const cache = createBoundedCache<string, number>(2);

cache.set('alpha', 1);
cache.set('beta', 2);

cache.get('alpha');     // touches 'alpha', making 'beta' the LRU entry
cache.set('gamma', 3);  // over capacity -> evicts 'beta'

cache.has('alpha');     // true
cache.has('beta');      // false (evicted)
cache.has('gamma');     // true

cache.peek('alpha');    // 1, without affecting recency
cache.delete('alpha');  // true
cache.clear();
cache.size();            // 0
```

`getOrCreate` computes and stores a value only on a miss — an explicitly
stored `null`/`undefined` still counts as a hit, so the creator function runs
at most once per key:

```ts
const value = cache.getOrCreate('key', () => expensiveCompute());
```

### `createCoordinateCache` — unbounded (x, y) cache

For when every tile/chunk must stay cached for the lifetime of the cache
(e.g. a finite, already-bounded world grid) and you don't want LRU overhead.

```ts
import { createCoordinateCache } from '@avioweave/bounded-cache';

const tiles = createCoordinateCache<string>();

tiles.set(3, 7, 'forest');
tiles.get(3, 7);                 // 'forest'
tiles.getOrCreate(4, 7, () => 'generated-on-demand');
tiles.has(3, 7);                 // true
tiles.delete(3, 7);
tiles.size();
```

### `createBoundedCoordinateCache` — LRU-bounded (x, y) cache

Same API as `createCoordinateCache`, but bounded with LRU eviction — the
pattern for an open-ended streaming world (procedural terrain chunks,
instanced-mesh buckets) where only a working set of nearby tiles should stay
resident.

```ts
import { createBoundedCoordinateCache } from '@avioweave/bounded-cache';

const chunks = createBoundedCoordinateCache<Float32Array>(256);

chunks.set(playerChunkX, playerChunkY, heightfield);
const nearby = chunks.getOrCreate(playerChunkX + 1, playerChunkY, () =>
  generateHeightfield(playerChunkX + 1, playerChunkY)
);
```

### `createBoundedBigIntCoordinateCache` — LRU-bounded `bigint` coordinates

Identical shape, keyed on `bigint` x/y for coordinate spaces that exceed safe
`number` precision (e.g. very large or astronomically-scaled worlds).

```ts
import { createBoundedBigIntCoordinateCache } from '@avioweave/bounded-cache';

const farChunks = createBoundedBigIntCoordinateCache<string>(128);

farChunks.set(10_000_000_000n, -42n, 'distant-sector');
farChunks.has(10_000_000_000n, -42n); // true
```

### `getOrCreateMapValue` / `getOrCreateWeakMapValue` / `getOrCreateCacheValue`

Small helpers for the same get-or-compute-and-store pattern against a plain
`Map`, a `WeakMap` (for caching per-object, GC-friendly data), or any
cache-like object (including the caches above):

```ts
import {
  getOrCreateMapValue,
  getOrCreateWeakMapValue,
  getOrCreateCacheValue,
} from '@avioweave/bounded-cache';

const perObject = new WeakMap<object, string>();
const label = getOrCreateWeakMapValue(perObject, someObject, () => computeLabel(someObject));

const plain = new Map<string, number>();
const total = getOrCreateMapValue(plain, 'count', () => 0);

const bounded = createBoundedCache<string, number>(16);
const n = getOrCreateCacheValue(bounded, 'key', () => 42);
```

## API summary

| Export | Shape |
| --- | --- |
| `createBoundedCache<Key, Value>(maxEntries?)` | `{ get, set, has, delete, peek, getOrCreate, clear, size }` |
| `createCoordinateCache<Value>()` | `{ get, set, has, delete, getOrCreate, clear, size }` keyed on `(x, y)` |
| `createBoundedCoordinateCache<Value>(maxEntries?)` | same shape, LRU-bounded |
| `createBoundedBigIntCoordinateCache<Value>(maxEntries?)` | same shape, `bigint` `(x, y)` |
| `getOrCreateMapValue(map, key, create)` | helper for `Map` |
| `getOrCreateWeakMapValue(map, key, create)` | helper for `WeakMap` |
| `getOrCreateCacheValue(cache, key, create)` | helper for any `CacheLike` |

Full types live in `src/types/`; see `src/**/*.test.ts` for the behavior
contract (eviction order, capacity edge cases, `null`/`undefined` handling)
each export is held to.

## Development

```sh
npm install
npm test        # vitest — 81 tests covering eviction order, capacity
                 # normalization, has/get/set/delete/peek, getOrCreate
npm run typecheck
npm run build    # emits dist/ (ESM + CJS + .d.ts) via tsup
```

## Origin

Ported from [`kognabo/cache-support`](https://git.lewismoten.com/kognabo/cache-support),
the Kognabo project's internal caching utility library. Kognabo is the
precursor to AvioWeave Sim. The source was a dependency-free TypeScript
package with no Kognabo-specific coupling, so it ported directly with no
adaptation needed to the caching logic itself.

## Vision

Several AvioWeave repos (`trees`, `surfaces`, and others) have each grown
their own ad hoc caching or `InstancedMesh`-bucket bookkeeping for
coordinate-keyed data. This repo exists so that pattern has one well-tested
home instead of a fourth or fifth reimplementation — see the
`avioweave-family-expansion` skill's note on watching for this exact kind of
duplication.

## Open questions

- Should `trees`/`surfaces`/`maps` actually adopt this, or is the ask here
  just "it exists if you want it"? Needs Lewis's call before any existing
  repo is asked to take a new dependency.
- Final name: `bounded-cache` is a placeholder; `cache` or `geoseed-cache`
  might read better alongside the rest of the family.

## License

MIT
