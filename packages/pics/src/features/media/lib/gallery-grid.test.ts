import { describe, expect, it } from "vitest";
import { gridMetrics, NARROW_MAX_PX, pageIndexForItem } from "./gallery-grid";

describe("gridMetrics", () => {
  it("uses three columns on narrow viewports, matching the stylesheet", () => {
    expect(gridMetrics(390).columns).toBe(3);
    expect(gridMetrics(NARROW_MAX_PX).columns).toBe(3);
  });

  it("fills as many 256px columns as fit once past the narrow breakpoint", () => {
    expect(gridMetrics(1000).columns).toBe(3);
    expect(gridMetrics(1320).columns).toBe(5);
  });

  it("never drops below one column, even at implausible widths", () => {
    expect(gridMetrics(640).columns).toBeGreaterThanOrEqual(1);
    expect(gridMetrics(0).columns).toBeGreaterThanOrEqual(1);
  });

  it("splits the full width across columns and gaps with nothing left over", () => {
    const { columns, gap, cellSize } = gridMetrics(1320);
    expect(cellSize * columns + gap * (columns - 1)).toBeCloseTo(1320);
  });

  it("derives row height from the square cell plus one gap", () => {
    const { cellSize, gap, itemsRowHeight } = gridMetrics(1320);
    expect(itemsRowHeight).toBeCloseTo(cellSize + gap);
  });

  it("gives headers a positive height so dates are never collapsed", () => {
    expect(gridMetrics(1320).headerHeight).toBeGreaterThan(0);
    expect(gridMetrics(390).headerHeight).toBeGreaterThan(0);
  });

  it("produces no NaN heights at zero width, before the container is measured", () => {
    const m = gridMetrics(0);
    expect(Number.isFinite(m.cellSize)).toBe(true);
    expect(Number.isFinite(m.itemsRowHeight)).toBe(true);
  });
});

describe("pageIndexForItem", () => {
  it("maps item indices onto fixed-size pages", () => {
    expect(pageIndexForItem(0, 50)).toBe(0);
    expect(pageIndexForItem(49, 50)).toBe(0);
    expect(pageIndexForItem(50, 50)).toBe(1);
    expect(pageIndexForItem(417, 50)).toBe(8);
  });
});
