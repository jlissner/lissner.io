import { describe, expect, it } from "vitest";
import {
  assignBarPosition,
  readViewerImageLayout,
} from "./viewer-image-layout";

const layout = {
  naturalWidth: 200,
  naturalHeight: 100,
  left: 10,
  top: 20,
  width: 100,
  height: 50,
};

describe("readViewerImageLayout", () => {
  it("returns null until the image has natural size", () => {
    expect(
      readViewerImageLayout({
        naturalWidth: 0,
        naturalHeight: 0,
        getBoundingClientRect: () => ({
          left: 0,
          top: 0,
          width: 0,
          height: 0,
        }),
      }),
    ).toBeNull();
  });

  it("copies natural size and the displayed rect", () => {
    expect(
      readViewerImageLayout({
        naturalWidth: 200,
        naturalHeight: 100,
        getBoundingClientRect: () => ({
          left: 10,
          top: 20,
          width: 100,
          height: 50,
        }),
      }),
    ).toEqual(layout);
  });
});

describe("assignBarPosition", () => {
  it("places the bar below the face when there is room", () => {
    expect(
      assignBarPosition({ x: 20, y: 10, width: 40, height: 20 }, layout, {
        width: 800,
        height: 600,
      }),
    ).toEqual({ left: 20, top: 47 });
  });
});
