import { describe, expect, it } from "vitest";
import { resolveViewerEscape } from "./media-viewer-escape";

describe("resolveViewerEscape", () => {
  it("closes video tagging before other layers", () => {
    expect(
      resolveViewerEscape({
        videoTaggingOpen: true,
        fullscreen: true,
        assigningFace: { x: 0 },
        reassigningFace: { personId: 1 },
      }),
    ).toBe("videoTagging");
  });

  it("exits fullscreen before assign and reassign", () => {
    expect(
      resolveViewerEscape({
        videoTaggingOpen: false,
        fullscreen: true,
        assigningFace: { x: 0 },
        reassigningFace: { personId: 1 },
      }),
    ).toBe("fullscreen");
  });

  it("cancels assign before reassign", () => {
    expect(
      resolveViewerEscape({
        videoTaggingOpen: false,
        fullscreen: false,
        assigningFace: { x: 0 },
        reassigningFace: { personId: 1 },
      }),
    ).toBe("assign");
  });

  it("cancels reassign before closing", () => {
    expect(
      resolveViewerEscape({
        videoTaggingOpen: false,
        fullscreen: false,
        assigningFace: null,
        reassigningFace: { personId: 1 },
      }),
    ).toBe("reassign");
  });

  it("closes the viewer when no inner layer is open", () => {
    expect(
      resolveViewerEscape({
        videoTaggingOpen: false,
        fullscreen: false,
        assigningFace: null,
        reassigningFace: null,
      }),
    ).toBe("close");
  });
});
