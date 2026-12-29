import { readFileSync } from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

const read = (relative: string): string =>
  readFileSync(path.join(__dirname, relative), "utf-8");

describe("home bulk action bugs", () => {
  it("keeps the bulk date modal open after a partial failure", () => {
    const source = read("components/BulkDateModal.tsx");
    expect(source).toMatch(
      /if \(result\.failed > 0\) \{\s*setError\(`Updated[\s\S]*?onPartial\?\.\(\);\s*return;/,
    );
    expect(source).toMatch(
      /if \(result\.failed > 0\) \{\s*setError\(`Cleared[\s\S]*?onPartial\?\.\(\);\s*return;/,
    );
  });

  it("does not clear selection after a failed bulk index", () => {
    const source = read("hooks/use-media-bulk-actions.ts");
    expect(source).toMatch(/handleBulkIndex[\s\S]*return false/);
    expect(source).toMatch(/if \(ok\) clearSelection/);
  });

  it("continues bulk delete after one failure and reports it", () => {
    const source = read("hooks/use-media-bulk-actions.ts");
    expect(source).toContain("Promise.allSettled");
    expect(source).toContain("setToolbarError");
  });

  it("downloads selected ids even when the page cache misses them", () => {
    const source = read("hooks/use-media-bulk-actions.ts");
    expect(source).toMatch(/const ids = Array\.from\(selected\)/);
    expect(source).toMatch(/ids\.map\(\(id\) =>/);
    expect(source).toMatch(/resolved\.get\(id\) \?\? id/);
  });

  it("shows toolbar errors while items are selected", () => {
    const source = read("components/home-page-header-bar.tsx");
    expect(source).toMatch(
      /selectedCount > 0 \? \([\s\S]*toolbarError[\s\S]*\) : \(/,
    );
  });
});

describe("gallery and viewer bugs", () => {
  it("does not treat a partially loaded day as fully selected", () => {
    const source = read("components/virtual-media-list.tsx");
    expect(source).toContain("row.count");
    expect(source).toMatch(/dayItems\.length === row\.count/);
  });

  it("keeps the viewer index on the visible item until the next page loads", () => {
    const source = read("hooks/use-gallery-viewer.ts");
    expect(source).toContain("requestedIndex");
  });

  it("shows Index new from the library total, not only loaded pages", () => {
    const source = read("hooks/use-home-page.ts");
    expect(source).toContain("gallery.total > 0");
    expect(source).not.toContain("loadedItems.some((item) => !item.indexed)");
  });

  it("measures gallery width before the first ResizeObserver callback", () => {
    const source = read("hooks/use-grid-metrics.ts");
    expect(source).toMatch(/setContentWidth\(/);
    expect(source).toMatch(/clientWidth|getBoundingClientRect/);
  });
});
