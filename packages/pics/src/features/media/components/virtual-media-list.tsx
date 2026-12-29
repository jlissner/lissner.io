import type { Virtualizer } from "@tanstack/react-virtual";
import type { CSSProperties } from "react";
import type { GalleryRow } from "../lib/gallery-rows";
import type { GridMetrics } from "../lib/gallery-grid";
import { MediaItemCell } from "./media-viewer/media-item-cell";
import { formatDateLabel, type MediaItem } from "./media-viewer/media-utils";

type VirtualRow = ReturnType<
  Virtualizer<HTMLDivElement, Element>["getVirtualItems"]
>[number];

interface VirtualMediaListProps {
  rows: GalleryRow[];
  virtualRows: VirtualRow[];
  totalSize: number;
  metrics: GridMetrics;
  getItemAtIndex: (index: number) => MediaItem | undefined;
  selected: Set<string>;
  selectionMode: boolean;
  onCheckboxToggle: (id: string) => void;
  onToggleSelectAllForDay: (items: MediaItem[]) => void;
  onOpenItem: (index: number) => void;
}

const indexRange = (firstIndex: number, count: number): number[] =>
  Array.from({ length: count }, (_, i) => firstIndex + i);

/** Absolutely positioned so row placement comes from geometry, not document flow. */
const rowStyle = (virtualRow: VirtualRow): CSSProperties => ({
  position: "absolute",
  top: 0,
  left: 0,
  width: "100%",
  height: virtualRow.size,
  transform: `translateY(${virtualRow.start}px)`,
});

function DayHeaderRow({
  row,
  getItemAtIndex,
  selected,
  onToggleSelectAllForDay,
}: {
  row: Extract<GalleryRow, { kind: "header" }>;
  getItemAtIndex: (index: number) => MediaItem | undefined;
  selected: Set<string>;
  onToggleSelectAllForDay: (items: MediaItem[]) => void;
}) {
  // Only loaded items can be selected, so the checkbox reflects what is on screen.
  const dayItems = indexRange(row.firstIndex, row.count).flatMap((i) => {
    const item = getItemAtIndex(i);
    return item ? [item] : [];
  });
  const selectedCount = dayItems.filter((item) => selected.has(item.id)).length;
  const dayFullyLoaded = dayItems.length === row.count;
  const allSelected =
    dayFullyLoaded && dayItems.length > 0 && selectedCount === dayItems.length;
  const someSelected = selectedCount > 0;

  return (
    <label className="section__header section__header--virtual">
      <span className="section__title">{formatDateLabel(row.day)}</span>
      <input
        type="checkbox"
        className="section__checkbox"
        checked={allSelected}
        disabled={dayItems.length === 0}
        ref={(el) => {
          if (el) el.indeterminate = someSelected && !allSelected;
        }}
        onChange={() => onToggleSelectAllForDay(dayItems)}
        onClick={(e) => e.stopPropagation()}
      />
    </label>
  );
}

function ItemsRow({
  row,
  metrics,
  getItemAtIndex,
  selected,
  selectionMode,
  onCheckboxToggle,
  onOpenItem,
}: {
  row: Extract<GalleryRow, { kind: "items" }>;
  metrics: GridMetrics;
  getItemAtIndex: (index: number) => MediaItem | undefined;
  selected: Set<string>;
  selectionMode: boolean;
  onCheckboxToggle: (id: string) => void;
  onOpenItem: (index: number) => void;
}) {
  return (
    <ul
      className="media-grid"
      style={
        {
          "--cols": metrics.columns,
          "--grid-gap": `${metrics.gap}px`,
        } as CSSProperties
      }
    >
      {indexRange(row.firstIndex, row.count).map((index) => {
        const item = getItemAtIndex(index);
        if (!item) {
          return (
            <li
              key={index}
              className="media-cell media-cell--pending"
              aria-hidden
            />
          );
        }
        return (
          <MediaItemCell
            key={item.id}
            item={item}
            selected={selected.has(item.id)}
            selectionMode={selectionMode}
            onCheckboxToggle={onCheckboxToggle}
            onCellClick={() =>
              selectionMode ? onCheckboxToggle(item.id) : onOpenItem(index)
            }
          />
        );
      })}
    </ul>
  );
}

/**
 * Renders only the rows the virtualizer asks for, at heights derived from the day
 * manifest. Unloaded cells render as same-sized placeholders, so a page arriving
 * swaps content in without moving anything.
 */
export function VirtualMediaList({
  rows,
  virtualRows,
  totalSize,
  metrics,
  getItemAtIndex,
  selected,
  selectionMode,
  onCheckboxToggle,
  onToggleSelectAllForDay,
  onOpenItem,
}: VirtualMediaListProps) {
  return (
    <div className="media-virtual" style={{ height: totalSize }}>
      {virtualRows.map((virtualRow) => {
        const row = rows[virtualRow.index];
        if (!row) return null;
        return (
          <div key={virtualRow.key} style={rowStyle(virtualRow)}>
            {row.kind === "header" ? (
              <DayHeaderRow
                row={row}
                getItemAtIndex={getItemAtIndex}
                selected={selected}
                onToggleSelectAllForDay={onToggleSelectAllForDay}
              />
            ) : (
              <ItemsRow
                row={row}
                metrics={metrics}
                getItemAtIndex={getItemAtIndex}
                selected={selected}
                selectionMode={selectionMode}
                onCheckboxToggle={onCheckboxToggle}
                onOpenItem={onOpenItem}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
