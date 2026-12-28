import { describe, expect, it } from "vitest";
import { resizeFaceBox } from "./face-box-resize";

const start = { x: 40, y: 30, width: 50, height: 40 };

describe("resizeFaceBox", () => {
  it("moves within image bounds", () => {
    expect(resizeFaceBox("move", start, 10, -10, 200, 100)).toEqual({
      x: 50,
      y: 20,
      width: 50,
      height: 40,
    });
  });

  it("grows from the south-east handle", () => {
    expect(resizeFaceBox("se", start, 8, 6, 200, 100)).toEqual({
      x: 40,
      y: 30,
      width: 58,
      height: 46,
    });
  });

  it("keeps the west edge when the drag would leave the image", () => {
    expect(resizeFaceBox("w", start, -50, 0, 200, 100)).toEqual(start);
  });
});
