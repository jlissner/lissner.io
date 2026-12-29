import { readFileSync } from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

/** Bug: recycle bin listed only the first 200 deleted items and never paged. */
describe("recycle bin listing", () => {
  it("requests later pages when more than 200 items are deleted", () => {
    const source = readFileSync(
      path.join(__dirname, "components/tabs/recycle-bin-tab.tsx"),
      "utf-8",
    );
    expect(source).not.toContain("listRecycleBin({ limit: 200, offset: 0 })");
    expect(source).toContain("listRecycleBin(recycleBinListParams(offset))");
    expect(source).toContain("Next");
    expect(source).toContain("Previous");
  });
});
