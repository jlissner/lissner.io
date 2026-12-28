import type { FaceBox } from "../../lib/media-viewer-types";

export interface ViewerImageLayout {
  naturalWidth: number;
  naturalHeight: number;
  left: number;
  top: number;
  width: number;
  height: number;
}

export function readViewerImageLayout(img: {
  naturalWidth: number;
  naturalHeight: number;
  getBoundingClientRect: () => {
    left: number;
    top: number;
    width: number;
    height: number;
  };
}): ViewerImageLayout | null {
  if (img.naturalWidth <= 0 || img.naturalHeight <= 0) return null;
  const rect = img.getBoundingClientRect();
  return {
    naturalWidth: img.naturalWidth,
    naturalHeight: img.naturalHeight,
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
  };
}

const BAR_WIDTH = 340;
const BAR_HEIGHT = 56;
const DROPDOWN_RESERVE = 200;
const GAP = 12;
const EDGE = 8;

export function assignBarPosition(
  box: FaceBox,
  layout: ViewerImageLayout,
  viewport: { width: number; height: number },
): { left: number; top: number } {
  const scaleX = layout.width / (layout.naturalWidth || 1);
  const scaleY = layout.height / (layout.naturalHeight || 1);
  const screenX = box.x * scaleX;
  const screenY = box.y * scaleY;
  const screenHeight = box.height * scaleY;
  const left = Math.max(
    EDGE,
    Math.min(layout.left + screenX, viewport.width - BAR_WIDTH - EDGE),
  );
  const faceTop = layout.top + screenY;
  const faceBottom = faceTop + screenHeight;
  const spaceBelow = viewport.height - faceBottom - GAP;
  const placeAbove =
    spaceBelow < BAR_HEIGHT + DROPDOWN_RESERVE &&
    faceTop > BAR_HEIGHT + DROPDOWN_RESERVE + GAP;
  const rawTop = placeAbove ? faceTop - BAR_HEIGHT - GAP : faceBottom + GAP;
  const top = Math.max(
    EDGE,
    Math.min(rawTop, viewport.height - BAR_HEIGHT - EDGE),
  );
  return { left, top };
}
