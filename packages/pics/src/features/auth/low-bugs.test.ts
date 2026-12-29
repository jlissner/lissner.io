import { readFileSync } from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

describe("auth low bugs", () => {
  it("reports a failed logout instead of ignoring it", () => {
    const auth = readFileSync(
      path.join(__dirname, "hooks/use-auth.ts"),
      "utf-8",
    );
    const app = readFileSync(
      path.join(__dirname, "../../app/authenticated-app.tsx"),
      "utf-8",
    );
    expect(auth).not.toMatch(/if \(!res\.ok\) \{\s*return;/);
    expect(app).toMatch(
      /logout[\s\S]*showToast|Logout failed|Could not log out/,
    );
  });
});
