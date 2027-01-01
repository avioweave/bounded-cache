# AUDIT — @avioweave/bounded-cache

Audited 2027-01-01. Fresh clone, `npm install`, `npm test`, `npm run typecheck`,
`npm run build` all run clean before any change (81 tests passing, tsup build
emits ESM+CJS+`.d.ts`, `npm view` confirms `0.1.0` is already live on the npm
registry). This is the repo in the org that already has real `.d.ts` types and
build/test tooling — that reputation holds up.

## What I checked

- **Eviction correctness.** Walked every LRU implementation by hand
  (`createBoundedCache`'s `Map`-reinsertion approach, and the doubly-linked-list
  approach used by `createBoundedCoordinateCache` /
  `createBoundedBigIntCoordinateCache`). Also ran an ad hoc 200-seed × 500-step
  randomized stress test against a naive reference LRU before committing
  anything, to cross-check eviction order under arbitrary interleavings of
  `set`/`get` — all passed. No eviction-order bug found.
- **Capacity edge cases.** `normalizeMaxEntries` (zero, negative, fractional,
  `NaN`, `Infinity`, `-Infinity`) is already covered by existing tests and
  matches the README's documented fallback-to-1 behavior.
- **`undefined`/`null` value handling.** Already tested and correct: an
  explicitly stored `undefined` counts as present (`has` true), and
  `getOrCreate` does not re-invoke the creator for it.
- **Coordinate-pair key collisions.** Checked fractional-vs-integer coordinate
  separation and large-integer coordinate pairs — already tested and correct.
  Noted (not a bug): `-0` and `0` collide as the same coordinate key, because
  `Map` key equality is SameValueZero. That's standard JS `Map`/`Number`
  semantics, not a library defect, and not worth special-casing.
- **Consumers.** `gh search code --owner avioweave "avioweave/bounded-cache"`
  and `"@avioweave/bounded-cache"` across the whole org: the only hit is
  `avioweave/avioweave.github.io`'s portfolio listing (README/index.html/
  repos.json), which just *names* the repo in the org directory — it does not
  import or use it. **No other AvioWeave repo (`trees`, `surfaces`, `maps`,
  etc.) consumes this package yet**, despite the README's own "Vision" section
  saying it exists to replace ad hoc caching in those repos.
- **Publish state.** Already published: `npm view @avioweave/bounded-cache`
  shows `0.1.0`, published ~10 hours before this audit, zero deps, `.d.ts`
  present in the tarball.

## What I changed

- Added `src/cache/createBoundedCache.lru-order.test.ts`: a seeded,
  deterministic property test (50 seeds × 100 operations each) that
  cross-checks `createBoundedCache` against an independent reference LRU
  implementation on every `set`/`get`/`has` call. This formalizes the ad hoc
  stress test I ran by hand into something that stays in the suite and keeps
  covering eviction order as the code changes, rather than relying on the
  existing suite's specific hand-picked scenarios alone. 82 tests now pass
  (`npm test`), typecheck and build still clean.

No source bugs were found or fixed — the eviction/capacity logic is already
correct under the randomized check above. This audit's contribution is
evidence (the property test) and the documentation below, not a code fix,
because I didn't find a real defect to fix.

## Needs Lewis's decision

1. **No TTL support exists anywhere in this package**, despite "eviction/TTL
   edge cases" being named as an audit target. Every cache here is pure
   LRU-by-capacity; there's no time-based expiry API at all (`set` takes no
   TTL argument, no background sweep, nothing). Options: (a) leave it
   capacity-only and drop TTL from this package's scope entirely (simplest,
   matches current README, zero-dependency promise stays easy), or (b) add an
   explicit TTL variant (e.g. `createBoundedCache` gaining an optional
   `ttlMs`, checked lazily on `get`/`has` rather than a timer sweep, to stay
   dependency-free). I did not add this speculatively — it's a new feature
   with real design tradeoffs (lazy-check-on-read vs. active sweep, clock
   injection for testability), not a "genuine gap" bug-fix, and the README
   never promised it.
2. **Zero real consumers.** The package's own "Vision" section proposes
   `trees`/`surfaces`/`maps` should adopt it instead of their own ad hoc
   caching, but none do yet. Is this package still "build it and see if
   anyone adopts it," or should a specific repo be assigned to integrate it
   next?
3. **Naming.** The README's own "Open questions" section already flags
   `bounded-cache` as a placeholder name (`cache` or `geoseed-cache` as
   alternatives) — unresolved, still true as of this audit, and it's already
   published to npm under the current name, so a rename now is a breaking
   version bump, not a free edit.
