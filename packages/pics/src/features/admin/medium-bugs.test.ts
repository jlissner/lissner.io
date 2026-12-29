import { readFileSync } from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

const read = (relative: string): string =>
  readFileSync(path.join(__dirname, relative), "utf-8");

describe("admin medium bugs", () => {
  it("treats Postgres integer columns as numbers", () => {
    const source = read("components/data-explorer.tsx");
    expect(source).not.toContain('includes("INT")');
    expect(source).toMatch(/integer|isIntegerColumn/);
  });

  it("confirms placeholder cleanup before deleting", () => {
    const source = read("components/tabs/maintenance-tab.tsx");
    expect(source).toContain("useConfirm");
    expect(source).toMatch(/handleCleanupPlaceholders[\s\S]*confirm\(/);
  });

  it("does not claim identity people cannot be deleted", () => {
    const source = read("components/tabs/directory-tab.tsx");
    expect(source).not.toContain("cannot be deleted");
  });
});
