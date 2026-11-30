import { describe, expect, it } from "vitest";
import {
  buildGalleryRows,
  monthsFromDays,
  pageIndicesForRows,
  rowIndexForMonth,
  totalFromDays,
} from "./gallery-rows";

const days = [
  { day: "2024-06-15", count: 7 },
  { day: "2024-06-14", count: 1 },
  { day: "2024-05-30", count: 4 },
];

describe("buildGalleryRows", () => {
  it("emits a header plus ceil(count / columns) grid rows per day", () => {
    const rows = buildGalleryRows(days, 3);
    expect(rows.map((r) => r.kind)).toEqual([
      "header",
      "items",
      "items",
      "items",
      "header",
      "items",
      "header",
      "items",
      "items",
    ]);
  });

  it("assigns firstIndex as the running global offset", () => {
    const rows = buildGalleryRows(days, 3);
    expect(
      rows.filter((r) => r.kind === "items").map((r) => r.firstIndex),
    ).toEqual([0, 3, 6, 7, 8, 11]);
  });

  it("gives the trailing row of a day only its remaining items", () => {
    const rows = buildGalleryRows(days, 3);
    const firstDayRows = rows.filter(
      (r) => r.kind === "items" && r.day === "2024-06-15",
    );
    expect(firstDayRows.map((r) => r.count)).toEqual([3, 3, 1]);
  });

  it("covers every item exactly once", () => {
    const rows = buildGalleryRows(days, 4);
    const covered = rows
      .filter((r) => r.kind === "items")
      .flatMap((r) =>
        Array.from({ length: r.count }, (_, i) => r.firstIndex + i),
      );
    expect(covered).toEqual([...Array(totalFromDays(days)).keys()]);
  });

  it("reflows to a single column per row when columns is 1", () => {
    const rows = buildGalleryRows([{ day: "2024-06-15", count: 3 }], 1);
    expect(rows.filter((r) => r.kind === "items")).toHaveLength(3);
  });

  it("treats a nonsensical column count as one column rather than dividing by zero", () => {
    const rows = buildGalleryRows([{ day: "2024-06-15", count: 2 }], 0);
    expect(rows.filter((r) => r.kind === "items")).toHaveLength(2);
  });

  it("skips empty days so no day renders a header with nothing under it", () => {
    const rows = buildGalleryRows([{ day: "2024-06-15", count: 0 }], 3);
    expect(rows).toEqual([]);
  });

  it("returns no rows for an empty manifest", () => {
    expect(buildGalleryRows([], 3)).toEqual([]);
  });
});

describe("rowIndexForMonth", () => {
  it("finds the first header of the month", () => {
    const rows = buildGalleryRows(days, 3);
    expect(rowIndexForMonth(rows, "2024-06")).toBe(0);
    expect(rowIndexForMonth(rows, "2024-05")).toBe(6);
  });

  it("returns -1 for a month with no items", () => {
    expect(rowIndexForMonth(buildGalleryRows(days, 3), "2023-01")).toBe(-1);
  });

  it("does not match a month whose key is a prefix of a different year", () => {
    const rows = buildGalleryRows([{ day: "2024-06-01", count: 1 }], 3);
    expect(rowIndexForMonth(rows, "2024-0")).toBe(-1);
  });
});

describe("monthsFromDays", () => {
  it("dedupes to distinct months, newest first", () => {
    expect(monthsFromDays(days)).toEqual(["2024-06", "2024-05"]);
  });
});

describe("pageIndicesForRows", () => {
  const manyDays = [{ day: "2024-06-15", count: 500 }];

  it("returns the single page covering an early row range", () => {
    const rows = buildGalleryRows(manyDays, 5);
    expect(pageIndicesForRows(rows, 0, 4, 50)).toEqual([0]);
  });

  it("returns every page a range straddles", () => {
    const rows = buildGalleryRows(manyDays, 5);
    // Rows 1..21 cover items 0..104, which spans pages 0, 1 and 2.
    expect(pageIndicesForRows(rows, 1, 21, 50)).toEqual([0, 1, 2]);
  });

  it("maps a deep range to only its own pages", () => {
    const rows = buildGalleryRows(manyDays, 5);
    // Rows 81..85 cover items 400..424, entirely inside page 8.
    expect(pageIndicesForRows(rows, 81, 85, 50)).toEqual([8]);
    // Rows 79..83 cover items 390..414, straddling the page 7/8 boundary.
    expect(pageIndicesForRows(rows, 79, 83, 50)).toEqual([7, 8]);
  });

  it("returns nothing when the range holds only headers", () => {
    const rows = buildGalleryRows([{ day: "2024-06-15", count: 1 }], 3);
    expect(pageIndicesForRows(rows, 0, 0, 50)).toEqual([]);
  });

  it("clamps a negative start rather than slicing from the end", () => {
    const rows = buildGalleryRows(manyDays, 5);
    expect(pageIndicesForRows(rows, -10, 2, 50)).toEqual([0]);
  });
});

describe("totalFromDays", () => {
  it("sums day counts", () => {
    expect(totalFromDays(days)).toBe(12);
  });

  it("is zero for an empty manifest", () => {
    expect(totalFromDays([])).toBe(0);
  });
});
