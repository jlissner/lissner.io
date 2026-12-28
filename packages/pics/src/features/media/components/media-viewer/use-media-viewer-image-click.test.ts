import { describe, expect, it } from "vitest";
import {
  imageCoordsFromPointer,
  resolveViewerImageClick,
} from "./use-media-viewer-image-click";
import type { FaceBox, TaggedFace } from "../../lib/media-viewer-types";

const detected: FaceBox = { x: 10, y: 10, width: 40, height: 40 };
const tagged: TaggedFace = {
  x: 80,
  y: 80,
  width: 40,
  height: 40,
  personId: 7,
  name: "Ada",
};

const faces = { detected: [detected], tagged: [tagged] };

describe("imageCoordsFromPointer", () => {
  it("maps a click into natural image pixels", () => {
    expect(
      imageCoordsFromPointer(
        60,
        40,
        { left: 10, top: 20, width: 100, height: 50 },
        200,
        100,
      ),
    ).toEqual({ x: 100, y: 40, imgWidth: 200, imgHeight: 100 });
  });
});

describe("resolveViewerImageClick", () => {
  const coords = { x: 20, y: 20, imgWidth: 400, imgHeight: 300 };

  it("ignores clicks outside tagging mode", () => {
    expect(
      resolveViewerImageClick({
        taggingMode: false,
        faces,
        useDetectedFaces: true,
        coords,
      }),
    ).toEqual({ kind: "none" });
  });

  it("reassigns when the click hits a tagged face", () => {
    expect(
      resolveViewerImageClick({
        taggingMode: true,
        faces,
        useDetectedFaces: true,
        coords: { x: 90, y: 90, imgWidth: 400, imgHeight: 300 },
      }),
    ).toEqual({ kind: "reassign", face: tagged });
  });

  it("assigns an untagged detection", () => {
    expect(
      resolveViewerImageClick({
        taggingMode: true,
        faces,
        useDetectedFaces: true,
        coords,
      }),
    ).toEqual({ kind: "assign", box: detected });
  });

  it("skips detections that already overlap a tag", () => {
    const overlappingTag: TaggedFace = {
      x: 30,
      y: 10,
      width: 40,
      height: 40,
      personId: 3,
      name: "Bea",
    };
    const result = resolveViewerImageClick({
      taggingMode: true,
      faces: { detected: [detected], tagged: [overlappingTag] },
      useDetectedFaces: true,
      coords: { x: 15, y: 20, imgWidth: 400, imgHeight: 300 },
    });
    expect(result.kind).toBe("assign");
    if (result.kind === "assign") {
      expect(result.box).not.toEqual(detected);
    }
  });

  it("places a manual box when detections are hidden", () => {
    const result = resolveViewerImageClick({
      taggingMode: true,
      faces,
      useDetectedFaces: false,
      coords,
    });
    expect(result).toEqual({
      kind: "assign",
      box: { x: 0, y: 0, width: 60, height: 60 },
    });
  });

  it("places a manual box on an empty area", () => {
    const result = resolveViewerImageClick({
      taggingMode: true,
      faces,
      useDetectedFaces: true,
      coords: { x: 200, y: 150, imgWidth: 400, imgHeight: 300 },
    });
    expect(result.kind).toBe("assign");
    if (result.kind === "assign") {
      expect(result.box.width).toBe(60);
      expect(result.box.height).toBe(60);
    }
  });
});
