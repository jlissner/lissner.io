import { describe, expect, it } from "vitest";
import {
  recycleBinCanGoNext,
  recycleBinCanGoPrev,
  recycleBinHasPages,
  recycleBinListParams,
  recycleBinNextOffset,
  recycleBinOffsetAfterPage,
  recycleBinPrevOffset,
  recycleBinRangeLabel,
} from "./recycle-bin-page";

describe("recycle bin paging", () => {
  it("asks for the page at the given offset", () => {
    expect(recycleBinListParams(200)).toEqual({ limit: 200, offset: 200 });
  });

  it("pages when more than 200 items are deleted", () => {
    expect(recycleBinHasPages(200)).toBe(false);
    expect(recycleBinHasPages(201)).toBe(true);
  });

  it("moves to the next and previous 200-item pages", () => {
    expect(recycleBinCanGoPrev(0)).toBe(false);
    expect(recycleBinCanGoNext(0, 201)).toBe(true);
    expect(recycleBinNextOffset(0, 201)).toBe(200);
    expect(recycleBinPrevOffset(200)).toBe(0);
    expect(recycleBinCanGoNext(200, 201)).toBe(false);
  });

  it("labels the visible range against the full total", () => {
    expect(recycleBinRangeLabel(200, 1, 201)).toBe("201–201 of 201");
  });

  it("steps back when the current page is emptied", () => {
    expect(recycleBinOffsetAfterPage(200, 0, 200)).toBe(0);
    expect(recycleBinOffsetAfterPage(200, 1, 201)).toBe(200);
  });
});
