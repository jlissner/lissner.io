import type { FaceBox } from "../../lib/media-viewer-types";

export type FaceBoxHandle =
  | "nw"
  | "n"
  | "ne"
  | "e"
  | "se"
  | "s"
  | "sw"
  | "w"
  | "move";

const MIN_NAT = 20;

function resizeWest(box: FaceBox, dx: number): FaceBox {
  const x = box.x + dx;
  if (x < 0) return box;
  return { ...box, x, width: Math.max(MIN_NAT, box.width - dx) };
}

function resizeNorth(box: FaceBox, dy: number): FaceBox {
  const y = box.y + dy;
  if (y < 0) return box;
  return { ...box, y, height: Math.max(MIN_NAT, box.height - dy) };
}

export function resizeFaceBox(
  handle: FaceBoxHandle,
  start: FaceBox,
  dx: number,
  dy: number,
  naturalWidth: number,
  naturalHeight: number,
): FaceBox {
  if (handle === "move") {
    return {
      ...start,
      x: Math.max(0, Math.min(naturalWidth - start.width, start.x + dx)),
      y: Math.max(0, Math.min(naturalHeight - start.height, start.y + dy)),
    };
  }

  const withEast = handle.includes("e")
    ? { ...start, width: Math.max(MIN_NAT, start.width + dx) }
    : start;
  const withWest = handle.includes("w") ? resizeWest(withEast, dx) : withEast;
  const withSouth = handle.includes("s")
    ? { ...withWest, height: Math.max(MIN_NAT, withWest.height + dy) }
    : withWest;
  return handle.includes("n") ? resizeNorth(withSouth, dy) : withSouth;
}
