import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import path from "path";

describe("media-viewer mobile gestures", () => {
  it("uses unified gesture hook on the media area only", () => {
    const filePath = path.join(__dirname, "media-viewer-media.tsx");
    const contents = readFileSync(filePath, "utf-8");
    expect(contents).toContain("useViewerGestures");
    expect(contents).toContain(
      'ref={swipeRef} className="viewer-content__media"',
    );
    expect(contents).not.toContain("useTapNav");
    expect(contents).not.toContain("useSwipeNav");
  });

  it("marks details controls as gesture-excluded", () => {
    const detailsPath = path.join(__dirname, "media-viewer-details-pane.tsx");
    const actionsPath = path.join(__dirname, "media-viewer-actions.tsx");
    const details = readFileSync(detailsPath, "utf-8");
    const actions = readFileSync(actionsPath, "utf-8");
    expect(details).toContain("data-viewer-gesture-ignore");
    expect(actions).toContain("Details & tags");
  });

  it("traps focus in nested tagging dialogs", () => {
    const reassign = readFileSync(
      path.join(__dirname, "media-viewer-reassign-modal.tsx"),
      "utf-8",
    );
    const videoTagging = readFileSync(
      path.join(__dirname, "media-viewer-video-tagging-modal.tsx"),
      "utf-8",
    );
    expect(reassign).toContain("<ModalPanel");
    expect(reassign).toContain("onEscape={onCancel}");
    expect(videoTagging).toContain("<ModalPanel");
    expect(videoTagging).toContain("onEscape={onClose}");
  });
});
