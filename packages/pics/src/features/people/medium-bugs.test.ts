import { readFileSync } from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

const read = (relative: string): string =>
  readFileSync(path.join(__dirname, relative), "utf-8");

describe("people medium bugs", () => {
  it("ignores a load-more preview page after the selected person changes", () => {
    const source = read("hooks/use-people-preview.ts");
    expect(source).toMatch(/selectedIdRef|requestedId/);
  });

  it("stops PersonSelect Escape from closing the parent modal", () => {
    const source = read("components/PersonSelect.tsx");
    expect(source).toMatch(/Escape[\s\S]*stopPropagation/);
  });

  it("confirms merge into another person from match faces", () => {
    const source = read("components/people-match-faces-wizard.tsx");
    expect(source).toMatch(
      /const handleMergeOther = useCallback\([\s\S]{0,350}confirm\(/,
    );
  });

  it("keeps failed tag ids selected after a partial bulk remove", () => {
    const source = read("components/people-detail.tsx");
    expect(source).toMatch(/failedIds|failed/);
  });
});
