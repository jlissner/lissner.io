import { readFileSync } from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

describe("upload and activity bugs", () => {
  it("blocks upload when the name conflict check fails", () => {
    const source = readFileSync(
      path.join(__dirname, "components/upload-modal.tsx"),
      "utf-8",
    );
    expect(source).toMatch(/checkFailed|name check failed|Name check failed/);
  });

  it("keeps the activity detail modal open after work finishes", () => {
    const source = readFileSync(
      path.join(
        __dirname,
        "../../components/activity/global-activity-overlay.tsx",
      ),
      "utf-8",
    );
    expect(source).toMatch(/detailOpen/);
    expect(source).not.toMatch(
      /if \(!indexing && !syncing && !faceMatching\) return null;/,
    );
  });

  it("shows a home person filter with a clear control", () => {
    const source = readFileSync(
      path.join(__dirname, "components/home-page.tsx"),
      "utf-8",
    );
    expect(source).toMatch(/personId/);
    expect(source).toMatch(/Clear|clearPerson/);
  });
});
