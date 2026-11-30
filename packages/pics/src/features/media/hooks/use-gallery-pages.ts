import { useQueries, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { getGalleryPage } from "../api";
import { galleryScopeKey, type GalleryScope } from "../lib/gallery-scope";
import { pageIndexForItem } from "../lib/gallery-grid";
import type { MediaItem } from "../components/media-viewer/media-utils";

export const GALLERY_PAGE_SIZE = 50;

const PAGE_QUERY_ROOT = ["media", "page"] as const;

/** Every page query, for invalidation after a mutation. */
export const galleryPagesRootKey = (): readonly unknown[] => PAGE_QUERY_ROOT;

/** The page carries its own index so results need no positional bookkeeping. */
interface GalleryPageSlice {
  pageIndex: number;
  items: MediaItem[];
}

const fetchPageSlice = async (
  scope: GalleryScope,
  pageIndex: number,
): Promise<GalleryPageSlice> => {
  const { items } = await getGalleryPage(
    scope,
    pageIndex * GALLERY_PAGE_SIZE,
    GALLERY_PAGE_SIZE,
  );
  return { pageIndex, items };
};

const combinePages = (
  results: Array<{ data?: GalleryPageSlice; isLoading: boolean }>,
): { pages: Map<number, MediaItem[]>; loadingPages: boolean } => ({
  pages: new Map(
    results.flatMap((r) =>
      r.data ? [[r.data.pageIndex, r.data.items] as const] : [],
    ),
  ),
  loadingPages: results.some((r) => r.isLoading),
});

/**
 * Fetches exactly the requested pages and nothing else. Keys carry only the scope
 * and the page index — no scroll window — so scrolling back over a range is a
 * cache hit rather than a refetch, and the grid never blanks mid-scroll.
 */
export function useGalleryPages(scope: GalleryScope, pageIndices: number[]) {
  const queryClient = useQueryClient();

  const { pages, loadingPages } = useQueries({
    queries: pageIndices.map((pageIndex) => ({
      queryKey: [...PAGE_QUERY_ROOT, galleryScopeKey(scope), pageIndex],
      queryFn: () => fetchPageSlice(scope, pageIndex),
      staleTime: 30_000,
    })),
    combine: combinePages,
  });

  const getItemAtIndex = useCallback(
    (index: number): MediaItem | undefined =>
      index < 0
        ? undefined
        : pages.get(pageIndexForItem(index, GALLERY_PAGE_SIZE))?.[
            index % GALLERY_PAGE_SIZE
          ],
    [pages],
  );

  const loadedItems = useMemo(
    () =>
      [...pages.keys()]
        .sort((a, b) => a - b)
        .flatMap((key) => pages.get(key) ?? []),
    [pages],
  );

  /** Global index of a loaded item, so a deep link can join index navigation. */
  const findLoadedIndex = useCallback(
    (id: string): number | null =>
      [...pages].reduce<number | null>((found, [pageIndex, items]) => {
        if (found != null) return found;
        const offset = items.findIndex((item) => item.id === id);
        return offset < 0 ? null : pageIndex * GALLERY_PAGE_SIZE + offset;
      }, null),
    [pages],
  );

  /**
   * Reads the whole page cache, not just the pages on screen, so acting on a
   * selection still works after scrolling away from it.
   */
  const resolveItems = useCallback(
    (ids: string[]): MediaItem[] => {
      const byId = new Map(
        queryClient
          .getQueriesData<GalleryPageSlice>({ queryKey: PAGE_QUERY_ROOT })
          .flatMap(([, data]) => data?.items ?? [])
          .map((item) => [item.id, item] as const),
      );
      return ids.flatMap((id) => {
        const item = byId.get(id);
        return item ? [item] : [];
      });
    },
    [queryClient],
  );

  return {
    getItemAtIndex,
    findLoadedIndex,
    loadedItems,
    resolveItems,
    loadingPages,
  };
}
