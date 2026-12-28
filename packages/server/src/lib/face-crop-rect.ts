type Box = { x: number; y: number; width: number; height: number };
type ExtractRect = { left: number; top: number; width: number; height: number };

/** Intersect a face box with image bounds for sharp `extract` (pixel coordinates). */
export const clampFaceExtractRect = (
  box: Box,
  imageWidth: number,
  imageHeight: number,
): ExtractRect | null => {
  const imgW = Math.max(1, Math.floor(imageWidth));
  const imgH = Math.max(1, Math.floor(imageHeight));
  const x1 = Math.max(0, Math.min(box.x, imgW));
  const y1 = Math.max(0, Math.min(box.y, imgH));
  const x2 = Math.max(x1, Math.min(box.x + box.width, imgW));
  const y2 = Math.max(y1, Math.min(box.y + box.height, imgH));
  const width = Math.round(x2 - x1);
  const height = Math.round(y2 - y1);
  if (width < 1 || height < 1) {
    return null;
  }
  return { left: Math.round(x1), top: Math.round(y1), width, height };
};
