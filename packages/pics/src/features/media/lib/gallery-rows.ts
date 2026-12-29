import { TimelineDayCount } from "@lissner/shared";

/**
 * A row of the gallery's scroll document. Rows are derived purely from day counts
 * plus the column count, so total scroll height is known before any item loads —
 * that is what lets a month jump resolve to an exact offset with no fetch.
 */
export type GalleryRow =
  | { kind: "header"; day: string; firstIndex: number; count: number }
  | { kind: "items"; day: string; firstIndex: number; count: number };

/** `firstIndex` is the global offset of the row's first item in the result set. */
export function buildGalleryRows(
  days: TimelineDayCount[],
  columns: number,
): GalleryRow[] {
  const cols = Math.max(1, Math.floor(columns));
  return days
    .filter((day) => day.count > 0)
    .reduce<{ rows: GalleryRow[]; offset: number }>(
      (acc, { day, count }) => {
        const gridRows = Array.from(
          { length: Math.ceil(count / cols) },
          (_, i) => ({
            kind: "items" as const,
            day,
            firstIndex: acc.offset + i * cols,
            count: Math.min(cols, count - i * cols),
          }),
        );
        return {
          rows: [
            ...acc.rows,
            { kind: "header" as const, day, firstIndex: acc.offset, count },
            ...gridRows,
          ],
          offset: acc.offset + count,
        };
      },
      { rows: [], offset: 0 },
    ).rows;
}

/** Distinct `YYYY-MM` keys, preserving the manifest's newest-first order. */
export function monthsFromDays(days: TimelineDayCount[]): string[] {
  return [...new Set(days.map(({ day }) => day.slice(0, 7)))];
}

/**
 * Row index of a month's first header, or -1 when the month has no items.
 * Months come from the same manifest as the rows, so a miss means the manifest
 * changed underneath the scrubber rather than a bad input.
 */
export function rowIndexForMonth(rows: GalleryRow[], monthKey: string): number {
  return rows.findIndex(
    (row) => row.kind === "header" && row.day.startsWith(`${monthKey}-`),
  );
}

/** Row that contains a global item index, or -1 when the index is outside the manifest. */
export function rowIndexForItem(rows: GalleryRow[], index: number): number {
  return rows.findIndex(
    (row) =>
      row.kind === "items" &&
      index >= row.firstIndex &&
      index < row.firstIndex + row.count,
  );
}

/**
 * Page indices covering the rows in `[startRow, endRow]`. The gallery fetches
 * exactly these, so scrolling only ever requests what is actually on screen.
 */
export function pageIndicesForRows(
  rows: GalleryRow[],
  startRow: number,
  endRow: number,
  pageSize: number,
): number[] {
  const visible = rows.slice(Math.max(0, startRow), endRow + 1);
  const itemRows = visible.filter((row) => row.kind === "items");
  if (itemRows.length === 0) return [];

  const first = itemRows[0]!.firstIndex;
  const last = itemRows.reduce(
    (max, row) => Math.max(max, row.firstIndex + row.count - 1),
    first,
  );
  const firstPage = Math.floor(first / pageSize);
  const lastPage = Math.floor(last / pageSize);
  return Array.from(
    { length: lastPage - firstPage + 1 },
    (_, i) => firstPage + i,
  );
}

/** Total items described by a manifest; the gallery's `total` is derived, not stored. */
export function totalFromDays(days: TimelineDayCount[]): number {
  return days.reduce((n, { count }) => n + count, 0);
}
