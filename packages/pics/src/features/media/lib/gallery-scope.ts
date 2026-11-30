import type { GallerySortBy, GalleryUrlState } from "./gallery-url";

/**
 * What the gallery is currently showing. Browsing and searching differ only in
 * which endpoints serve the day manifest and item pages, so modelling them as one
 * union lets a single set of hooks drive both.
 */
export type GalleryScope =
  | { mode: "list"; sortBy: GallerySortBy; personId: number | null }
  | { mode: "search"; sortBy: GallerySortBy; q: string };

export function galleryScopeFromUrl(url: GalleryUrlState): GalleryScope {
  return url.q != null
    ? { mode: "search", sortBy: url.sortBy, q: url.q }
    : { mode: "list", sortBy: url.sortBy, personId: url.personId };
}

/**
 * Query-key fragment identifying the result set. It deliberately carries no
 * scroll or window state, so revisiting a range is a cache hit instead of a
 * refetch — that absence is what keeps the grid from blanking mid-scroll.
 */
export function galleryScopeKey(
  scope: GalleryScope,
): Record<string, string | number | null> {
  return scope.mode === "search"
    ? { mode: "search", sortBy: scope.sortBy, q: scope.q }
    : { mode: "list", sortBy: scope.sortBy, personId: scope.personId };
}
