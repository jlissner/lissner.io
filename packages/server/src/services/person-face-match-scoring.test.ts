import { describe, expect, it } from "vitest";
import { scorePlaceholderAgainstNamed } from "./person-face-match-scoring.js";

describe("scorePlaceholderAgainstNamed", () => {
  const sim = (a: number[], b: number[]) =>
    a.reduce((s, v, i) => s + v * (b[i] ?? 0), 0);

  it("returns suggestions above the similarity floor", () => {
    const out = scorePlaceholderAgainstNamed(
      [[1, 0]],
      [2, 3],
      new Map([
        [2, "Bob"],
        [3, "Carol"],
      ]),
      new Map([
        [2, [[0.99, 0]]],
        [3, [[0.1, 0]]],
      ]),
      sim,
    );
    expect(out.length).toBeGreaterThanOrEqual(1);
    expect(out[0]?.personId).toBe(2);
  });
});
