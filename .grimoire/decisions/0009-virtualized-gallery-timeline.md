---
status: accepted
date: 2026-11-24
deciders: joe
---

# Virtualized gallery driven by a per-day count manifest

## Context and Problem Statement

The home gallery paginated with `useInfiniteQuery` over `limit`/`offset` pages, windowed around a `startOffset` that was part of the React Query key. Scrolling and jumping to a month from the timeline scrubber were both visibly janky:

- Changing `startOffset` created a cacheless query, so `isLoading` flipped true and the list component early-returned a "Loading…" paragraph. The whole grid unmounted and the scroll container collapsed to zero height.
- `jumpToOffset` wrote `scrollTop = 0` one animation frame after the state change, long before the fetch resolved, so the reset applied to an empty container.
- At `scrollTop = 0` the top sentinel (20px tall, `rootMargin: 200px`) was unavoidably intersecting, so `loadPrevious()` fired immediately and prepended a page above the user.
- `loadMore` snapshotted `scrollTop`, awaited the fetch, then reassigned it two frames later. Appending below the viewport never moves `scrollTop`, so this only yanked the user back to wherever they were when the fetch began.
- Month jumps floored the offset to a page boundary with no follow-up scroll, so clicking a month landed on an arbitrary nearby date.

The root cause is structural: with offset windowing the client cannot know the document height or where any date lives until it has fetched the items, so every navigation is a guess followed by a corrective scroll write.

## Decision Drivers

- Scroll position must never be programmatically corrected; corrective writes are what fight the user.
- Clicking a month must land on that month exactly, regardless of how far into the library it is.
- Total scroll height must be correct from the first paint so the scrollbar does not resize while browsing.
- The day-grouped layout (date header plus a responsive grid per day) must be preserved.

## Considered Options

1. Patch the existing offset-window code: keep previous data during a jump, delete the scroll restoration, stabilize the observers, and scroll to the month section after load.
2. Virtualize the list over a server-provided per-day count manifest.
3. Switch to keyset/cursor pagination with native CSS `overflow-anchor` for anchoring.

## Decision Outcome

Chosen: **option 2**, virtualize over a per-day count manifest.

The server exposes one compact endpoint per mode returning `{ day, count }[]` for the entire filtered result set, ordered identically to the page queries. Because `.media-cell` is `aspect-ratio: 1`, the client can derive exact row geometry from day counts plus the current column count, with no measurement and no loaded items:

- Each day contributes one header row and `ceil(count / columns)` grid rows.
- Each row carries `firstIndex`, its global offset into the ordered result set.
- Total height is the sum of row heights, known upfront.

Item pages are then fetched on demand for the visible `firstIndex` range, keyed by page index with no window state in the key, so revisiting a range is a cache hit rather than a refetch.

A month jump becomes `rowIndexForMonth(rows, monthKey)` followed by `scrollToIndex`. It is synchronous and exact, and requires no network round trip to position.

This deletes the entire class of bugs rather than patching instances of it: no sentinels, no intersection observers, no `scrollTop` writes, no window state, and no page-boundary approximation.

### Consequences

Good:

- No corrective scroll writes anywhere in the gallery.
- Month jumps are exact and instant, including into ranges never loaded.
- Constant DOM size regardless of library size, so scrolling cost no longer grows as the user browses.
- The server loses more code than it gains: distinct-months and offset-for-month queries and their routes are replaced by one day-counts query per mode.

Bad / accepted:

- Adds `@tanstack/react-virtual` as a dependency. Hand-rolling scroll-to-index against a non-window scroll element is precisely where hand-written windowing goes wrong, so this is worth the liability.
- The manifest and the page queries must agree exactly on filtering and ordering. A mismatch desyncs row geometry from the items that land in it, which is a visible correctness bug rather than a graceful degradation.
- Mutations must invalidate the manifest in addition to the item pages, or row geometry goes stale.
- The media viewer can no longer navigate neighbors by scanning a dense `items` array, since loaded pages are sparse. It navigates by global index instead.

## Timezone correctness

Day bucketing must agree between server and client or row heights disagree with their contents.

Previously the server derived months with `SUBSTR(CAST(ts AS TEXT), 1, 7)`, which renders a `timestamptz` in the Postgres session timezone, while the client grouped by browser-local calendar day. These disagree for items near midnight.

The client now sends `Intl.DateTimeFormat().resolvedOptions().timeZone` and the server buckets with `AT TIME ZONE`, so the manifest matches the client's own day grouping by construction. This also fixes the pre-existing month-boundary mismatch in the scrubber.

## More Information

Supersedes nothing. Implements the behavior already specified by `features/media/home-gallery.feature`, "Timeline navigation on wide layout".
