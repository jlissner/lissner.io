import { describe, expect, it } from "vitest";
import { scaleFaceBoxToImage } from "./faces.js";

describe("scaleFaceBoxToImage", () => {
  it("maps detector-space boxes to full-image pixels", () => {
    const scaled = scaleFaceBoxToImage(
      { x: 100, y: 50, width: 80, height: 90 },
      2,
      2,
    );
    expect(scaled).toEqual({ x: 200, y: 100, width: 160, height: 180 });
  });

  it("is identity when scale is 1", () => {
    const box = { x: 10, y: 20, width: 30, height: 40 };
    expect(scaleFaceBoxToImage(box, 1, 1)).toEqual(box);
  });
});
