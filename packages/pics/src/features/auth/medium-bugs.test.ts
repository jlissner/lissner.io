import { readFileSync } from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

describe("auth session bugs", () => {
  it("does not treat an /auth/me network failure as logged out", () => {
    const source = readFileSync(
      path.join(__dirname, "hooks/use-auth.ts"),
      "utf-8",
    );
    expect(source).not.toMatch(/catch \{\s*return null;/);
  });
});
