import { readFileSync } from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

const read = (relative: string): string =>
  readFileSync(path.join(__dirname, relative), "utf-8");

describe("admin remaining bugs", () => {
  it("keeps data explorer rows visible while the table query refetches", () => {
    const source = read("components/data-explorer.tsx");
    expect(source).not.toMatch(/const loading = tableDataQuery\.isFetching/);
    expect(source).toMatch(/isLoading|isPending/);
  });
});
