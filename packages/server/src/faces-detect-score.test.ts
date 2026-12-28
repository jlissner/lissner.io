import { describe, expect, it } from "vitest";
import { MIN_FACE_DETECT_CONFIDENCE, isAcceptableFaceScore } from "./faces.js";

describe("isAcceptableFaceScore", () => {
  it("keeps a score at the floor", () => {
    expect(isAcceptableFaceScore(MIN_FACE_DETECT_CONFIDENCE)).toBe(true);
  });

  it("drops a score under the floor", () => {
    expect(isAcceptableFaceScore(MIN_FACE_DETECT_CONFIDENCE - 0.01)).toBe(
      false,
    );
  });

  it("drops a missing score", () => {
    expect(isAcceptableFaceScore(undefined)).toBe(false);
    expect(isAcceptableFaceScore(null)).toBe(false);
  });
});
