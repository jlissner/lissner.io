import { describe, expect, it } from "vitest";
import { formatElapsed } from "./format-elapsed";

describe("formatElapsed", () => {
  it("formats minutes and seconds", () => {
    expect(formatElapsed(75)).toBe("1:15");
  });

  it("returns null for missing or negative values", () => {
    expect(formatElapsed(null)).toBeNull();
    expect(formatElapsed(-1)).toBeNull();
  });
});
