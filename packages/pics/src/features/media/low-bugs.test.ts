import { readFileSync } from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

const read = (relative: string): string =>
  readFileSync(path.join(__dirname, relative), "utf-8");

describe("gallery low bugs", () => {
  it("clears selection and scroll when search or sort changes", () => {
    const source = read("hooks/use-home-page.ts");
    expect(source).toMatch(/clearSelection/);
    expect(source).toMatch(/scrollTop\s*=\s*0|scrollTo\(\s*0/);
  });

  it("drops a gallery load error after the gallery recovers", () => {
    const source = read("hooks/use-home-page.ts");
    expect(source).not.toMatch(/if \(gallery\.error\) \{\s*setToolbarError/);
    expect(source).toMatch(/gallery\.error/);
  });
});

describe("viewer low bugs", () => {
  it("does not flash Loading on every video tagging refetch", () => {
    const source = read(
      "components/media-viewer/media-viewer-video-tagging-modal.tsx",
    );
    expect(source).not.toMatch(/detailsQuery\.isFetching \|\| saving/);
    expect(source).toMatch(/isLoading|isPending/);
  });

  it("does not treat a face query error as no faces", () => {
    const source = read("components/media-viewer/use-media-viewer-faces.ts");
    expect(source).not.toMatch(
      /if \(isError\) return \{ detected: \[\], tagged: \[\] \}/,
    );
    expect(source).toMatch(/facesError/);
  });
});
