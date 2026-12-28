import { useCallback } from "react";
import type { FaceBox, TaggedFace } from "../../lib/media-viewer-types";

export interface ImageClickCoords {
  x: number;
  y: number;
  imgWidth: number;
  imgHeight: number;
}

export type ViewerImageClickResult =
  | { kind: "none" }
  | { kind: "reassign"; face: TaggedFace }
  | { kind: "assign"; box: FaceBox };

function overlaps(a: FaceBox, b: FaceBox): boolean {
  const interLeft = Math.max(a.x, b.x);
  const interTop = Math.max(a.y, b.y);
  const interRight = Math.min(a.x + a.width, b.x + b.width);
  const interBottom = Math.min(a.y + a.height, b.y + b.height);
  if (interRight <= interLeft || interBottom <= interTop) return false;
  const interArea = (interRight - interLeft) * (interBottom - interTop);
  const aArea = a.width * a.height;
  return interArea / aArea > 0.3;
}

function containsPoint(box: FaceBox, x: number, y: number): boolean {
  return (
    x >= box.x &&
    x <= box.x + box.width &&
    y >= box.y &&
    y <= box.y + box.height
  );
}

export function imageCoordsFromPointer(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
  naturalWidth: number,
  naturalHeight: number,
): ImageClickCoords {
  const imgWidth = naturalWidth || 1;
  const imgHeight = naturalHeight || 1;
  return {
    x: (clientX - rect.left) * (imgWidth / rect.width),
    y: (clientY - rect.top) * (imgHeight / rect.height),
    imgWidth,
    imgHeight,
  };
}

function manualFaceBox(coords: ImageClickCoords): FaceBox {
  const size = Math.max(
    60,
    Math.min(150, Math.min(coords.imgWidth, coords.imgHeight) * 0.12),
  );
  const half = size / 2;
  return {
    x: Math.max(0, Math.min(coords.imgWidth - size, coords.x - half)),
    y: Math.max(0, Math.min(coords.imgHeight - size, coords.y - half)),
    width: size,
    height: size,
  };
}

export function resolveViewerImageClick(options: {
  taggingMode: boolean;
  faces: { detected: FaceBox[]; tagged: TaggedFace[] } | null;
  useDetectedFaces: boolean;
  coords: ImageClickCoords;
}): ViewerImageClickResult {
  if (!options.taggingMode) return { kind: "none" };

  if (options.faces) {
    const tagged = options.faces.tagged.find((face) =>
      containsPoint(face, options.coords.x, options.coords.y),
    );
    if (tagged) return { kind: "reassign", face: tagged };

    if (options.useDetectedFaces) {
      const detected = options.faces.detected.find((box) => {
        const alreadyTagged = options.faces!.tagged.some((face) =>
          overlaps(box, face),
        );
        return (
          !alreadyTagged &&
          containsPoint(box, options.coords.x, options.coords.y)
        );
      });
      if (detected) return { kind: "assign", box: detected };
    }
  }

  return { kind: "assign", box: manualFaceBox(options.coords) };
}

export function useMediaViewerImageClick(
  imgRef: React.RefObject<HTMLImageElement | null>,
  faces: { detected: FaceBox[]; tagged: TaggedFace[] } | null,
  taggingMode: boolean,
  useDetectedFaces: boolean,
  setAssigningFace: (f: FaceBox | null) => void,
  setReassigningFace: (f: TaggedFace | null) => void,
) {
  return useCallback(
    (e: React.MouseEvent) => {
      const img = imgRef.current;
      if (!img) return;
      const result = resolveViewerImageClick({
        taggingMode,
        faces,
        useDetectedFaces,
        coords: imageCoordsFromPointer(
          e.clientX,
          e.clientY,
          img.getBoundingClientRect(),
          img.naturalWidth,
          img.naturalHeight,
        ),
      });
      if (result.kind === "reassign") {
        setReassigningFace(result.face);
        return;
      }
      if (result.kind === "assign") setAssigningFace(result.box);
    },
    [
      taggingMode,
      faces,
      useDetectedFaces,
      imgRef,
      setAssigningFace,
      setReassigningFace,
    ],
  );
}
