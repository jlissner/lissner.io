import { useCallback, useEffect, useRef, useMemo } from "react";
import { getMediaDetails } from "../api";
import {
  MEDIA_URL_QUERY_KEY,
  parseMediaIdFromSearchString,
} from "../lib/media-viewer-url";
import {
  shouldOpenViewerFromUrl,
  shouldSkipViewerUrlWrite,
} from "../lib/media-viewer-url-sync-state";
import type { MediaItem } from "../components/media-viewer/media-utils";

function currentQueryString(): string {
  const raw = window.location.search;
  return raw.startsWith("?") ? raw.slice(1) : raw;
}

function mediaIdFromWindowLocation(): string | null {
  return parseMediaIdFromSearchString(window.location.search);
}

function removeMediaParamFromUrl(): void {
  const params = new URLSearchParams(currentQueryString());
  params.delete(MEDIA_URL_QUERY_KEY);
  const path = window.location.pathname;
  const qs = params.toString();
  const full = qs === "" ? path : `${path}?${qs}`;
  window.history.replaceState({}, "", full);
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
  const skipNextUrlWrite = useRef(false);
  const viewingIdRef = useRef<string | null>(null);

  useEffect(() => {
    viewingIdRef.current = viewing?.id ?? null;
  }, [viewing?.id]);

  useEffect(() => {
    if (shouldSkipViewerUrlWrite(skipNextUrlWrite.current)) {
      skipNextUrlWrite.current = false;
      return;
    }
    const params = new URLSearchParams(currentQueryString());
    const prevMedia = params.get(MEDIA_URL_QUERY_KEY);
    const nextId = viewing?.id ?? null;

    if (nextId == null) return;
    if (prevMedia === nextId) return;

    params.set(MEDIA_URL_QUERY_KEY, nextId);
    const path = window.location.pathname;
    const qs = params.toString();
    const full = qs === "" ? path : `${path}?${qs}`;
    const currentFull = window.location.pathname + window.location.search;
    if (full === currentFull) return;

    const openingFirstTime = prevMedia == null || prevMedia === "";
    if (openingFirstTime) {
      window.history.pushState({}, "", full);
    } else {
      window.history.replaceState({}, "", full);
    }
  }, [viewing?.id]);

  const syncFromUrl = useCallback(
    (clearWhenMissing: boolean) => {
      const urlId = mediaIdFromWindowLocation();
      if (urlId == null) {
        if (clearWhenMissing) onClear();
        return;
      }
      if (!shouldOpenViewerFromUrl(urlId, viewingIdRef.current)) return;
      const found = items.find((i) => i.id === urlId);
      if (found) {
        skipNextUrlWrite.current = true;
        onOpenItem(found);
        return;
      }
      void getMediaDetails(urlId)
        .then((details) => {
          if (mediaIdFromWindowLocation() !== urlId) return;
          if (!shouldOpenViewerFromUrl(urlId, viewingIdRef.current)) return;
          skipNextUrlWrite.current = true;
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
    skipNextUrlWrite.current = true;
    onClear();
  }, [onClear]);

  return useMemo(() => ({ dismissViewing }), [dismissViewing]);
}
