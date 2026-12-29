import { readFileSync } from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

/** Bug: slashless admin paths concatenated onto `/api` or the API host. */
describe("admin API paths", () => {
  it("starts every admin request path with /", () => {
    const source = readFileSync(path.join(__dirname, "api.ts"), "utf-8");
    const slashless = [...source.matchAll(/[`'"]admin\//g)].map(
      (match) => match[0],
    );
    expect(source).toMatch(/[`'"]\/admin\//);
    expect(slashless).toEqual([]);
  });
});
