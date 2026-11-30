/**
 * Row geometry for the virtualized gallery.
 *
 * JS owns these numbers and applies them as inline heights, rather than letting
 * CSS decide and measuring afterwards. Measurement would mean the virtualizer
 * estimates distant rows and corrects once they render, and those corrections are
 * exactly the scroll jumps this layout exists to avoid. Mirroring the spacing
 * tokens is the price of an exact, measurement-free document height.
 */

export const NARROW_MAX_PX = 639;

/** Mirrors `repeat(auto-fill, minmax(256px, 1fr))` on `.media-grid`. */
const MIN_CELL_PX = 256;
const NARROW_COLUMNS = 3;

/** `--space-1` narrow, `--space-2` wide. */
const NARROW_GAP_PX = 4;
const WIDE_GAP_PX = 8;

/** Date label line box plus its `.section__header` bottom margin. */
const NARROW_HEADER_PX = 20 + 8;
const WIDE_HEADER_PX = 24 + 12;

/** Space above each date header, replacing `.section` bottom margin. */
const NARROW_SECTION_GAP_PX = 16;
const WIDE_SECTION_GAP_PX = 32;

export interface GridMetrics {
  columns: number;
  gap: number;
  cellSize: number;
  headerHeight: number;
  itemsRowHeight: number;
}

const columnsForWidth = (contentWidth: number, gap: number): number =>
  contentWidth <= NARROW_MAX_PX
    ? NARROW_COLUMNS
    : Math.max(1, Math.floor((contentWidth + gap) / (MIN_CELL_PX + gap)));

/**
 * Derives columns and row heights from the scroll container's content width.
 * Cells are square (`.media-cell` is `aspect-ratio: 1`), so a row's height
 * follows from its width and never changes as thumbnails load.
 */
export function gridMetrics(contentWidth: number): GridMetrics {
  const narrow = contentWidth <= NARROW_MAX_PX;
  const gap = narrow ? NARROW_GAP_PX : WIDE_GAP_PX;
  const columns = columnsForWidth(contentWidth, gap);
  const usable = Math.max(0, contentWidth - gap * (columns - 1));
  const cellSize = usable / columns;
  const sectionGap = narrow ? NARROW_SECTION_GAP_PX : WIDE_SECTION_GAP_PX;
  return {
    columns,
    gap,
    cellSize,
    headerHeight: (narrow ? NARROW_HEADER_PX : WIDE_HEADER_PX) + sectionGap,
    itemsRowHeight: cellSize + gap,
  };
}

/** Page index holding a global item index. */
export const pageIndexForItem = (index: number, pageSize: number): number =>
  Math.floor(index / pageSize);
