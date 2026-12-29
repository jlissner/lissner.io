import { readFileSync } from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

const read = (relative: string): string =>
  readFileSync(path.join(__dirname, relative), "utf-8");

describe("admin low bugs", () => {
  it("keeps the server body on permanent recycle delete failures", () => {
    const source = read("api.ts");
    expect(source).not.toContain(
      "throw new Error(`Permanent delete failed (${res.status})`)",
    );
    expect(source).toMatch(/permanentlyDeleteMedia[\s\S]*apiJson/);
  });

  it("shows data explorer table-list errors", () => {
    const source = read("components/data-explorer.tsx");
    expect(source).toMatch(/tablesQuery\.isError|tablesError/);
  });
});
