import { describe, expect, it } from "vitest";
import {
  shouldOpenViewerFromUrl,
  shouldSkipViewerUrlWrite,
} from "./media-viewer-url-sync-state";

describe("shouldOpenViewerFromUrl", () => {
  it("does not reopen the item already on screen", () => {
    expect(shouldOpenViewerFromUrl("abc", "abc")).toBe(false);
  });

  it("opens when the URL id differs from the viewer", () => {
    expect(shouldOpenViewerFromUrl("abc", "xyz")).toBe(true);
    expect(shouldOpenViewerFromUrl("abc", null)).toBe(true);
  });
});

describe("shouldSkipViewerUrlWrite", () => {
  it("skips only the write that follows a URL-driven open", () => {
    expect(shouldSkipViewerUrlWrite(true)).toBe(true);
    expect(shouldSkipViewerUrlWrite(false)).toBe(false);
  });
});
