import { useEffect, useMemo, useState, type RefObject } from "react";
import { gridMetrics, type GridMetrics } from "../lib/gallery-grid";

/**
 * Tracks the scroll container's content width and derives the grid's columns and
 * row heights from it. JS owning these numbers is what lets the virtualizer place
 * rows without measuring them.
 */
export function useGridMetrics(
  containerRef: RefObject<HTMLElement | null>,
): GridMetrics {
  const [contentWidth, setContentWidth] = useState(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    setContentWidth(el.clientWidth);
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const box = entry.contentBoxSize?.[0];
      setContentWidth(box ? box.inlineSize : entry.contentRect.width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [containerRef]);

  return useMemo(() => gridMetrics(contentWidth), [contentWidth]);
}
