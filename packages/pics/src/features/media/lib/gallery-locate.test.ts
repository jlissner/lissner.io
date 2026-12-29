import { describe, expect, it } from "vitest";
import {
  dayIndexRange,
  galleryDayKey,
  pageIndicesForIndexRange,
} from "./gallery-locate";
import { buildGalleryRows, rowIndexForItem } from "./gallery-rows";

const days = [
  { day: "2024-06-15", count: 7 },
  { day: "2024-06-14", count: 1 },
  { day: "2024-05-30", count: 4 },
];

describe("galleryDayKey", () => {
  it("buckets an instant in the caller time zone", () => {
    expect(galleryDayKey("2024-06-15T04:00:00.000Z", "UTC")).toBe("2024-06-15");
    expect(galleryDayKey("2024-06-15T04:00:00.000Z", "America/Chicago")).toBe(
      "2024-06-14",
    );
  });
});

describe("dayIndexRange", () => {
  it("returns the global offset of a manifest day", () => {
    expect(dayIndexRange(days, "2024-06-14")).toEqual({
      start: 7,
      count: 1,
    });
  });

  it("returns null when the day is missing", () => {
    expect(dayIndexRange(days, "2024-01-01")).toBeNull();
  });
});

describe("pageIndicesForIndexRange", () => {
  it("covers every page that overlaps the range", () => {
    expect(pageIndicesForIndexRange(7, 1, 50)).toEqual([0]);
    expect(pageIndicesForIndexRange(48, 5, 50)).toEqual([0, 1]);
  });
});

describe("rowIndexForItem", () => {
  it("finds the items row that contains a global index", () => {
    const rows = buildGalleryRows(days, 3);
    expect(rowIndexForItem(rows, 0)).toBe(1);
    expect(rowIndexForItem(rows, 7)).toBeGreaterThan(0);
  });
});
