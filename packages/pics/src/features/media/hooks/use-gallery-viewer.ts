import { useCallback, useEffect, useState } from "react";
import type { MediaItem } from "../components/media-viewer/media-utils";

interface UseGalleryViewerOptions {
  getItemAtIndex: (index: number) => MediaItem | undefined;
  /** Global index of a loaded item, for deep links that arrive without one. */
  findLoadedIndex: (id: string) => number | null;
  /** Lets the gallery keep the viewer’s page pinned while stepping. */
  onIndexChange?: (index: number | null) => void;
}

/**
 * Which item the viewer is showing, tracked by global index.
 *
 * `item` is held separately rather than derived, so stepping to an index whose
 * page is still in flight keeps the current image on screen instead of blanking.
 */
export function useGalleryViewer({
  getItemAtIndex,
  findLoadedIndex,
  onIndexChange,
}: UseGalleryViewerOptions) {
  const [index, setIndex] = useState<number | null>(null);
  const [item, setItem] = useState<MediaItem | null>(null);

  const pending = index == null ? undefined : getItemAtIndex(index);

  useEffect(() => {
    if (pending && pending.id !== item?.id) setItem(pending);
  }, [pending, item?.id]);

  useEffect(() => {
    if (item == null || index != null) return;
    const placed = findLoadedIndex(item.id);
    if (placed == null) return;
    setIndex(placed);
    onIndexChange?.(placed);
  }, [item, index, findLoadedIndex, onIndexChange]);

  const openAtIndex = useCallback(
    (next: number) => {
      setIndex(next);
      onIndexChange?.(next);
      const found = getItemAtIndex(next);
      if (found) setItem(found);
    },
    [getItemAtIndex, onIndexChange],
  );

  /** Deep links know the item but not its position; place it when we can. */
  const openItem = useCallback(
    (next: MediaItem) => {
      setItem(next);
      const placed = findLoadedIndex(next.id);
      setIndex(placed);
      onIndexChange?.(placed);
    },
    [findLoadedIndex, onIndexChange],
  );

  const placeAtIndex = useCallback(
    (next: number) => {
      setIndex(next);
      onIndexChange?.(next);
    },
    [onIndexChange],
  );

  const close = useCallback(() => {
    setIndex(null);
    setItem(null);
    onIndexChange?.(null);
  }, [onIndexChange]);

  return { index, item, openAtIndex, openItem, placeAtIndex, close };
}
