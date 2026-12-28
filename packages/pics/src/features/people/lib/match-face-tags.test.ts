import { describe, expect, it } from "vitest";
import type { PersonMediaPreviewItem } from "@lissner/shared";
import {
  collectPersonFaceTags,
  faceTagImagePath,
  checkedIdsAfterChange,
  nextPreviewId,
  toggledFaceSelection,
  withoutFaceTag,
  withoutFaceTags,
} from "./match-face-tags";

const face = (
  id: string,
  box: Partial<PersonMediaPreviewItem> = {},
): PersonMediaPreviewItem => ({
  id,
  filename: `${id}.jpg`,
  originalName: `${id}.jpg`,
  mimeType: "image/jpeg",
  size: 12,
  uploadedAt: "2026-01-01T00:00:00.000Z",
  indexed: true,
  backedUp: false,
  x: 1,
  y: 2,
  width: 30,
  height: 40,
  ...box,
});

describe("faceTagImagePath", () => {
  it("uses the face crop when the tag has a box", () => {
    expect(faceTagImagePath(face("a"), 9)).toBe("/media/a/face/9?v=12");
  });

  it("uses the thumbnail when the tag has no box", () => {
    expect(
      faceTagImagePath(
        face("a", { x: null, y: null, width: null, height: null }),
        9,
      ),
    ).toBe("/media/a/thumbnail?v=12");
  });
});

describe("withoutFaceTag", () => {
  it("drops only the removed photo", () => {
    expect(
      withoutFaceTag([face("a"), face("b")], "a").map((item) => item.id),
    ).toEqual(["b"]);
  });
});

describe("withoutFaceTags", () => {
  it("drops every selected photo and keeps the rest", () => {
    expect(
      withoutFaceTags([face("a"), face("b"), face("c")], ["a", "c"]).map(
        (item) => item.id,
      ),
    ).toEqual(["b"]);
  });
});

describe("nextPreviewId", () => {
  it("keeps the current preview when that photo remains", () => {
    expect(nextPreviewId([{ id: "a" }, { id: "b" }], "b")).toBe("b");
  });

  it("uses the first remaining photo when the preview left", () => {
    expect(nextPreviewId([{ id: "b" }, { id: "c" }], "a")).toBe("b");
  });

  it("has no preview when nothing remains", () => {
    expect(nextPreviewId([], "a")).toBeNull();
  });
});

describe("toggledFaceSelection", () => {
  it("selects the full loaded id list", () => {
    expect(toggledFaceSelection(["a", "b", "c"], false)).toEqual([
      "a",
      "b",
      "c",
    ]);
  });

  it("clears the selection when every loaded id is selected", () => {
    expect(toggledFaceSelection(["a", "b", "c"], true)).toEqual([]);
  });
});

describe("checkedIdsAfterChange", () => {
  it("keeps failed ids that are still on the person", () => {
    expect(checkedIdsAfterChange(["a", "b", "c"], ["b", "c"], ["a"])).toEqual([
      "b",
      "c",
    ]);
  });

  it("clears the selection when fewer than two tags remain", () => {
    expect(checkedIdsAfterChange(["a", "b"], ["b"], ["a"])).toEqual([]);
  });
});

describe("collectPersonFaceTags", () => {
  it("loads every page of face tags", async () => {
    const pages = [
      Array.from({ length: 500 }, (_, i) => face(`p${i}`)),
      [face("last")],
    ];
    const listPage = async (
      _personId: number,
      options: { limit: number; offset: number },
    ): Promise<PersonMediaPreviewItem[]> =>
      options.offset === 0 ? pages[0]! : pages[1]!;

    const all = await collectPersonFaceTags(4, listPage);
    expect(all).toHaveLength(501);
    expect(all[500]?.id).toBe("last");
  });
});
