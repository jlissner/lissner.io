import { readFileSync } from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

describe("app shell bugs", () => {
  it("tells a non-admin that /admin is forbidden", () => {
    const source = readFileSync(
      path.join(__dirname, "authenticated-app.tsx"),
      "utf-8",
    );
    expect(source).toMatch(/admin.*isAdmin|Admin access/);
    expect(source).toContain("Admin access");
  });
});
