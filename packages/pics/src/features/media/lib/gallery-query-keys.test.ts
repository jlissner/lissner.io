import { describe, expect, it } from "vitest";
import {
  galleryPagesRootKey,
  galleryTimelineRootKey,
} from "./gallery-query-keys";

describe("gallery query keys", () => {
  it("exposes the page and timeline roots used for invalidation", () => {
    expect(galleryPagesRootKey()).toEqual(["media", "page"]);
    expect(galleryTimelineRootKey()).toEqual(["media", "timeline-days"]);
  });
});
