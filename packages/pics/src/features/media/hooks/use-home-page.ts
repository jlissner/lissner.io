import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { errorMessage } from "@/api";
import { useActivity } from "@/components/activity/activity-provider";
import { galleryScopeFromUrl } from "../lib/gallery-scope";
import { invalidateGalleryQueries } from "../lib/invalidate-gallery";
import { useGalleryViewer } from "./use-gallery-viewer";
import { useGalleryUrlState } from "./use-gallery-url";
import { useMediaBulkActions } from "./use-media-bulk-actions";
import { useMediaSelection } from "./use-media-selection";
import { useLocateViewerIndex } from "./use-locate-viewer-index";
import { useMediaViewerUrlSync } from "./use-media-viewer-url-sync";
import { useVirtualGallery } from "./use-virtual-gallery";

export function useHomePage() {
  const activity = useActivity();
  const queryClient = useQueryClient();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const galleryUrl = useGalleryUrlState();
  const scope = useMemo(() => galleryScopeFromUrl(galleryUrl), [galleryUrl]);
  const isSearchMode = scope.mode === "search";

  const [toolbarError, setToolbarError] = useState<string | null>(null);
  const [viewingIndex, setViewingIndex] = useState<number | null>(null);

  const invalidateGallery = useCallback(() => {
    invalidateGalleryQueries(queryClient);
  }, [queryClient]);

  const gallery = useVirtualGallery({
    scope,
    scrollContainerRef,
    viewingIndex,
  });

  const viewer = useGalleryViewer({
    getItemAtIndex: gallery.getItemAtIndex,
    findLoadedIndex: gallery.findLoadedIndex,
    onIndexChange: setViewingIndex,
  });

  const { dismissViewing } = useMediaViewerUrlSync({
    viewing: viewer.item,
    onOpenItem: viewer.openItem,
    onClear: viewer.close,
    items: gallery.loadedItems,
  });

  useLocateViewerIndex({
    item: viewer.item,
    index: viewer.index,
    scope,
    days: gallery.days,
    sortBy: galleryUrl.sortBy,
    onPlace: viewer.placeAtIndex,
    onScrollToIndex: gallery.jumpToIndex,
  });

  const mediaSelection = useMediaSelection();
  const bulkActions = useMediaBulkActions({
    invalidateGallery,
    resolveItems: gallery.resolveItems,
    selected: mediaSelection.selected,
    setSelected: mediaSelection.setSelected,
    clearSelection: mediaSelection.clearSelection,
    setToolbarError,
  });

  const prevActivityBusy = useRef(false);
  const indexPolling = activity?.index.inProgress ?? false;
  const hasUnindexed = gallery.total > 0;
  const galleryError = gallery.error
    ? errorMessage(
        gallery.error,
        isSearchMode ? "Search failed" : "Load failed",
      )
    : null;
  const clearSelection = mediaSelection.clearSelection;

  useEffect(() => {
    clearSelection();
    const el = scrollContainerRef.current;
    if (el) el.scrollTop = 0;
  }, [galleryUrl.q, galleryUrl.sortBy, galleryUrl.personId, clearSelection]);

  useEffect(() => {
    if (!activity) {
      prevActivityBusy.current = false;
      return;
    }
    const busy = activity.index.inProgress || activity.sync.inProgress;
    if (prevActivityBusy.current && !busy) invalidateGallery();
    prevActivityBusy.current = busy;
  }, [activity, invalidateGallery]);

  const handleGalleryUpdate = useCallback(() => {
    invalidateGallery();
  }, [invalidateGallery]);

  const onSelectViewerIndex = useCallback(
    (next: number) => {
      viewer.openAtIndex(next);
    },
    [viewer],
  );

  return {
    scrollContainerRef,
    scope,
    isSearchMode,
    committedSearchQuery: galleryUrl.q ?? "",
    onCommitSearch: galleryUrl.setQ,
    activeSearchQuery: isSearchMode ? scope.q : null,
    searching: isSearchMode && gallery.loading,
    sortBy: galleryUrl.sortBy,
    setSortBy: galleryUrl.setSortBy,
    personId: galleryUrl.personId,
    setPersonId: galleryUrl.setPersonId,
    toolbarError: toolbarError ?? galleryError,
    handleIndex: bulkActions.handleIndex,
    indexPolling,
    hasUnindexed,
    selected: mediaSelection.selected,
    setSelected: mediaSelection.setSelected,
    selectionMode: mediaSelection.selectionMode,
    clearSelection,
    toggleSelect: mediaSelection.toggleSelect,
    handleCheckboxToggle: mediaSelection.handleCheckboxToggle,
    toggleSelectAllForDay: mediaSelection.toggleSelectAllForDay,
    handleBulkDownload: bulkActions.handleBulkDownload,
    handleBulkDeleteWrapped: bulkActions.handleBulkDeleteWrapped,
    handleBulkIndexWrapped: bulkActions.handleBulkIndexWrapped,
    bulkAction: bulkActions.bulkAction,
    handleDelete: bulkActions.handleDelete,
    handleGalleryUpdate,
    invalidateGallery,
    gallery,
    viewer: {
      item: viewer.item,
      index: viewer.index,
      openAtIndex: viewer.openAtIndex,
      dismissViewing,
      onSelectIndex: onSelectViewerIndex,
    },
  };
}
