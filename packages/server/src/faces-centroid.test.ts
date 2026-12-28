import { describe, expect, it } from "vitest";
import { centroidDescriptor } from "./faces.js";

describe("centroidDescriptor", () => {
  it("returns L2-normalized mean for multiple vectors", () => {
    const c = centroidDescriptor([
      [1, 0],
      [1, 0],
    ]);
    expect(c).toEqual([1, 0]);
  });

  it("returns null for empty input", () => {
    expect(centroidDescriptor([])).toBeNull();
  });
});
