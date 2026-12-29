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
 * `requestedIndex` holds the next target until that page arrives, so a second
 * Next cannot skip the unloaded item.
 */
export function useGalleryViewer({
  getItemAtIndex,
  findLoadedIndex,
  onIndexChange,
}: UseGalleryViewerOptions) {
  const [index, setIndex] = useState<number | null>(null);
  const [item, setItem] = useState<MediaItem | null>(null);
  const [requestedIndex, setRequestedIndex] = useState<number | null>(null);

  const lookupIndex = requestedIndex ?? index;
  const pending = lookupIndex == null ? undefined : getItemAtIndex(lookupIndex);

  useEffect(() => {
    if (requestedIndex != null) {
      const found = getItemAtIndex(requestedIndex);
      if (!found) return;
      setIndex(requestedIndex);
      setItem(found);
      setRequestedIndex(null);
      return;
    }
    if (pending && pending.id !== item?.id) setItem(pending);
  }, [pending, item?.id, requestedIndex, getItemAtIndex]);

  useEffect(() => {
    if (item == null || index != null) return;
    const placed = findLoadedIndex(item.id);
    if (placed == null) return;
    setIndex(placed);
    onIndexChange?.(placed);
  }, [item, index, findLoadedIndex, onIndexChange]);

  const openAtIndex = useCallback(
    (next: number) => {
      onIndexChange?.(next);
      const found = getItemAtIndex(next);
      if (found) {
        setRequestedIndex(null);
        setIndex(next);
        setItem(found);
        return;
      }
      setRequestedIndex(next);
    },
    [getItemAtIndex, onIndexChange],
  );

  /** Deep links know the item but not its position; place it when we can. */
  const openItem = useCallback(
    (next: MediaItem) => {
      setRequestedIndex(null);
      setItem(next);
      const placed = findLoadedIndex(next.id);
      setIndex(placed);
      onIndexChange?.(placed);
    },
    [findLoadedIndex, onIndexChange],
  );

  const placeAtIndex = useCallback(
    (next: number) => {
      setRequestedIndex(null);
      setIndex(next);
      onIndexChange?.(next);
    },
    [onIndexChange],
  );

  const close = useCallback(() => {
    setRequestedIndex(null);
    setIndex(null);
    setItem(null);
    onIndexChange?.(null);
  }, [onIndexChange]);

  return { index, item, openAtIndex, openItem, placeAtIndex, close };
}
