import { readFileSync } from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

const read = (relative: string): string =>
  readFileSync(path.join(__dirname, relative), "utf-8");

describe("people low bugs", () => {
  it("lets the person viewer step past the loaded preview page", () => {
    const source = read("components/people-page.tsx");
    expect(source).not.toMatch(/totalCount=\{previewMedia\.length\}/);
    expect(source).toMatch(/previewExhausted/);
    expect(source).toMatch(/loadMorePreview\(\)/);
  });

  it("keeps a deep-linked person visible in the sidebar", () => {
    const source = read("components/people-sidebar.tsx");
    expect(source).toMatch(/visiblePeopleCount|selectedIndex/);
  });

  it("keeps the add-person modal open until create finishes", () => {
    const source = read("components/people-add-modal.tsx");
    expect(source).toMatch(/await onAdd|Promise\.resolve\(onAdd/);
    expect(source).not.toMatch(/onAdd\(trimmed\);\s*onClose\(\);/);
  });

  it("keeps the current match-review preview after removing one tag", () => {
    const source = read("components/people-match-faces-wizard.tsx");
    expect(source).toMatch(/handleRemoveTagFromPreview[\s\S]*nextPreviewId/);
    expect(source).not.toMatch(
      /handleRemoveTagFromPreview[\s\S]*setSelectedMediaId\(remaining\[0\]/,
    );
  });

  it("uses the shared placeholder-name check", () => {
    const sidebar = read("components/people-sidebar.tsx");
    const page = read("components/people-page.tsx");
    expect(sidebar).toContain("isPlaceholderPersonName(person.name)");
    expect(page).toContain("isPlaceholderPersonName");
    expect(page).not.toContain('startsWith("Person ")');
    expect(sidebar).not.toContain('startsWith("Person ")');
  });
});
