import { useCallback, useEffect, useMemo, useRef } from "react";
import { getMediaDetails } from "../api";
import {
  parseMediaIdFromSearchString,
  searchWithMediaId,
  searchWithoutMediaId,
} from "../lib/media-viewer-url";
import {
  shouldOpenViewerFromUrl,
  viewerUrlWriteFromViewingId,
} from "../lib/media-viewer-url-sync-state";
import type { MediaItem } from "../components/media-viewer/media-utils";

function mediaIdFromWindowLocation(): string | null {
  return parseMediaIdFromSearchString(window.location.search);
}

function hrefForSearch(search: string): string {
  const path = window.location.pathname;
  return search === "" ? path : `${path}?${search}`;
}

function writeSearch(search: string, mode: "push" | "replace"): void {
  const full = hrefForSearch(search);
  const current = window.location.pathname + window.location.search;
  if (full === current) return;
  if (mode === "push") {
    window.history.pushState({}, "", full);
    return;
  }
  window.history.replaceState({}, "", full);
}

function writeMediaIdToUrl(mediaId: string, mode: "push" | "replace"): void {
  writeSearch(searchWithMediaId(window.location.search, mediaId), mode);
}

function removeMediaParamFromUrl(): void {
  writeSearch(searchWithoutMediaId(window.location.search), "replace");
}

interface UseMediaViewerUrlSyncArgs {
  viewing: MediaItem | null;
  onOpenItem: (item: MediaItem) => void;
  onClear: () => void;
  /** Items currently in the page cache; a miss falls back to fetching details. */
  items: MediaItem[];
}

export function useMediaViewerUrlSync({
  viewing,
  onOpenItem,
  onClear,
  items,
}: UseMediaViewerUrlSyncArgs): { dismissViewing: () => void } {
  const viewingId = viewing?.id ?? null;
  const viewingIdRef = useRef(viewingId);
  viewingIdRef.current = viewingId;

  useEffect(() => {
    const write = viewerUrlWriteFromViewingId(
      viewingId,
      mediaIdFromWindowLocation(),
    );
    if (write.type === "none") return;
    writeMediaIdToUrl(write.mediaId, write.type);
  }, [viewingId]);

  const syncFromUrl = useCallback(
    (clearWhenMissing: boolean) => {
      const urlId = mediaIdFromWindowLocation();
      if (urlId == null) {
        if (clearWhenMissing) onClear();
        return;
      }
      if (!shouldOpenViewerFromUrl(urlId, viewingIdRef.current)) return;
      const found = items.find((item) => item.id === urlId);
      if (found) {
        onOpenItem(found);
        return;
      }
      void getMediaDetails(urlId)
        .then((details) => {
          if (mediaIdFromWindowLocation() !== urlId) return;
          if (!shouldOpenViewerFromUrl(urlId, viewingIdRef.current)) return;
          onOpenItem(details);
        })
        .catch((err) => {
          console.error({ err, urlId }, "Deep-link media details fetch failed");
          if (mediaIdFromWindowLocation() !== urlId) return;
          removeMediaParamFromUrl();
          onClear();
        });
    },
    [items, onOpenItem, onClear],
  );

  useEffect(() => {
    syncFromUrl(false);
  }, [syncFromUrl]);

  useEffect(() => {
    const onPop = () => {
      syncFromUrl(true);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [syncFromUrl]);

  const dismissViewing = useCallback(() => {
    removeMediaParamFromUrl();
    onClear();
  }, [onClear]);

  return useMemo(() => ({ dismissViewing }), [dismissViewing]);
}
