import { useLayoutEffect, useState, type RefObject } from "react";
import {
  readViewerImageLayout,
  type ViewerImageLayout,
} from "./viewer-image-layout";

export function useViewerImageLayout(
  imgRef: RefObject<HTMLImageElement | null>,
  src: string,
): ViewerImageLayout | null {
  const [layout, setLayout] = useState<ViewerImageLayout | null>(null);

  useLayoutEffect(() => {
    const img = imgRef.current;
    setLayout(null);
    if (!img) return;

    const measure = (): void => {
      setLayout(readViewerImageLayout(img));
    };

    measure();
    img.addEventListener("load", measure);
    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(measure);
    observer?.observe(img);
    window.addEventListener("resize", measure);

    return () => {
      img.removeEventListener("load", measure);
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [imgRef, src]);

  return layout;
}
