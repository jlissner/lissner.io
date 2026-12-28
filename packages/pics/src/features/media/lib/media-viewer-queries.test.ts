import { describe, expect, it } from "vitest";
import {
  facesFromResponse,
  mediaContentQueryKey,
  mediaDetailsQueryKey,
  mediaFacesQueryKey,
} from "./media-viewer-queries";

describe("media viewer query keys", () => {
  it("scopes details, faces, and text content by media id", () => {
    expect(mediaDetailsQueryKey("abc")).toEqual(["media", "details", "abc"]);
    expect(mediaFacesQueryKey("abc")).toEqual(["media", "faces", "abc"]);
    expect(mediaContentQueryKey("abc")).toEqual(["media", "content", "abc"]);
  });
});

describe("facesFromResponse", () => {
  it("defaults missing arrays to empty lists", () => {
    expect(facesFromResponse({})).toEqual({ detected: [], tagged: [] });
  });
});
