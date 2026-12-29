import { useVirtualizer } from "@tanstack/react-virtual";
import { useCallback, useMemo, type RefObject } from "react";
import {
  buildGalleryRows,
  monthsFromDays,
  pageIndicesForRows,
  rowIndexForItem,
  rowIndexForMonth,
} from "../lib/gallery-rows";
import { pageIndexForItem } from "../lib/gallery-grid";
import type { GalleryScope } from "../lib/gallery-scope";
import { useGalleryPages, GALLERY_PAGE_SIZE } from "./use-gallery-pages";
import { useGalleryTimeline } from "./use-gallery-timeline";
import { useGridMetrics } from "./use-grid-metrics";

/** Rows rendered beyond the viewport, so a fast scroll stays ahead of the fetch. */
const OVERSCAN_ROWS = 6;

interface UseVirtualGalleryOptions {
  scope: GalleryScope;
  scrollContainerRef: RefObject<HTMLDivElement | null>;
  /** Item index open in the viewer, whose page must stay loaded for next/prev. */
  viewingIndex: number | null;
}

/**
 * The gallery's scroll document: exact row geometry from the day manifest, a
 * virtualizer over those rows, and on-demand pages for whatever is visible.
 *
 * Nothing here ever writes `scrollTop`. Jumping to a month is a `scrollToIndex`
 * against geometry that is already correct, which is why it neither fetches nor
 * reflows.
 */
export function useVirtualGallery({
  scope,
  scrollContainerRef,
  viewingIndex,
}: UseVirtualGalleryOptions) {
  const metrics = useGridMetrics(scrollContainerRef);
  const timeline = useGalleryTimeline(scope);

  const rows = useMemo(
    () => buildGalleryRows(timeline.days, metrics.columns),
    [timeline.days, metrics.columns],
  );

  const months = useMemo(() => monthsFromDays(timeline.days), [timeline.days]);

  // TanStack Virtual is intentionally incompatible with React Compiler memoization.
  // eslint-disable-next-line react-hooks/incompatible-library -- scroll geometry must stay live
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: (index) =>
      rows[index]?.kind === "header"
        ? metrics.headerHeight
        : metrics.itemsRowHeight,
    overscan: OVERSCAN_ROWS,
  });

  const virtualRows = virtualizer.getVirtualItems();

  const pageIndices = useMemo(() => {
    const first = virtualRows[0]?.index ?? 0;
    const last = virtualRows[virtualRows.length - 1]?.index ?? -1;
    const visible = pageIndicesForRows(rows, first, last, GALLERY_PAGE_SIZE);
    // Keep the viewer's neighbours loaded so next/prev never dead-ends.
    const viewerPages =
      viewingIndex == null
        ? []
        : [viewingIndex - 1, viewingIndex, viewingIndex + 1]
            .filter((i) => i >= 0)
            .map((i) => pageIndexForItem(i, GALLERY_PAGE_SIZE));
    return [...new Set([...visible, ...viewerPages])].sort((a, b) => a - b);
  }, [virtualRows, rows, viewingIndex]);

  const {
    getItemAtIndex,
    findLoadedIndex,
    loadedItems,
    resolveItems,
    loadingPages,
  } = useGalleryPages(scope, pageIndices);

  const jumpToMonth = useCallback(
    (monthKey: string) => {
      const rowIndex = rowIndexForMonth(rows, monthKey);
      if (rowIndex < 0) return;
      virtualizer.scrollToIndex(rowIndex, { align: "start" });
    },
    [rows, virtualizer],
  );

  const jumpToIndex = useCallback(
    (index: number) => {
      const rowIndex = rowIndexForItem(rows, index);
      if (rowIndex < 0) return;
      virtualizer.scrollToIndex(rowIndex, { align: "center" });
    },
    [rows, virtualizer],
  );

  return {
    rows,
    virtualizer,
    virtualRows,
    metrics,
    months,
    days: timeline.days,
    total: timeline.total,
    getItemAtIndex,
    findLoadedIndex,
    loadedItems,
    resolveItems,
    jumpToMonth,
    jumpToIndex,
    /** Only the manifest gates the empty/loading states; pages fill in beneath. */
    loading: timeline.loading,
    loadingPages,
    error: timeline.error,
  };
}
