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
