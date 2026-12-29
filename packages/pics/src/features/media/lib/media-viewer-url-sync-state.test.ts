import { readFileSync } from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import {
  shouldOpenViewerFromUrl,
  viewerUrlWriteFromViewingId,
} from "./media-viewer-url-sync-state";
import { searchWithMediaId, searchWithoutMediaId } from "./media-viewer-url";

describe("shouldOpenViewerFromUrl", () => {
  it("does not reopen the item already on screen", () => {
    expect(shouldOpenViewerFromUrl("abc", "abc")).toBe(false);
  });

  it("opens when the URL id differs from the viewer", () => {
    expect(shouldOpenViewerFromUrl("abc", "xyz")).toBe(true);
    expect(shouldOpenViewerFromUrl("abc", null)).toBe(true);
  });
});

describe("viewerUrlWriteFromViewingId", () => {
  it("does not clear a deep link before the viewer opens", () => {
    expect(viewerUrlWriteFromViewingId(null, "abc")).toEqual({ type: "none" });
  });

  it("does not rewrite the URL when it already matches the viewing id", () => {
    expect(viewerUrlWriteFromViewingId("abc", "abc")).toEqual({ type: "none" });
  });

  it("pushes the first open and replaces later steps", () => {
    expect(viewerUrlWriteFromViewingId("abc", null)).toEqual({
      type: "push",
      mediaId: "abc",
    });
    expect(viewerUrlWriteFromViewingId("xyz", "abc")).toEqual({
      type: "replace",
      mediaId: "xyz",
    });
  });
});

describe("media search helpers", () => {
  it("sets media without dropping other gallery params", () => {
    expect(searchWithMediaId("?q=beach&sort=uploaded", "abc")).toBe(
      "q=beach&sort=uploaded&media=abc",
    );
  });

  it("removes only the media param", () => {
    expect(searchWithoutMediaId("?person=1&media=abc")).toBe("person=1");
  });
});

describe("useMediaViewerUrlSync", () => {
  it("writes the URL from the viewing id without a skip flag", () => {
    const source = readFileSync(
      path.join(__dirname, "../hooks/use-media-viewer-url-sync.ts"),
      "utf-8",
    );
    expect(source).toContain("viewerUrlWriteFromViewingId");
    expect(source).toContain("viewing?.id");
    expect(source).not.toContain("skipNextUrlWrite");
  });
});
