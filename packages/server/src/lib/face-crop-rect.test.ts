import { describe, expect, it } from "vitest";
import { clampFaceExtractRect } from "./face-crop-rect.js";

describe("clampFaceExtractRect", () => {
  it("returns the box when fully inside the image", () => {
    expect(
      clampFaceExtractRect({ x: 10, y: 20, width: 50, height: 60 }, 800, 600),
    ).toEqual({
      left: 10,
      top: 20,
      width: 50,
      height: 60,
    });
  });

  it("clips boxes that extend past the image edge", () => {
    expect(
      clampFaceExtractRect({ x: 790, y: 0, width: 40, height: 100 }, 800, 600),
    ).toEqual({
      left: 790,
      top: 0,
      width: 10,
      height: 100,
    });
  });

  it("returns null when the box is completely outside the image", () => {
    expect(
      clampFaceExtractRect({ x: 900, y: 900, width: 50, height: 50 }, 800, 600),
    ).toBeNull();
  });
});
