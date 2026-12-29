import { useCallback, useEffect, useRef, useState } from "react";
import { isPlaceholderPersonName } from "@lissner/shared";
import type { MergeSuggestion } from "../lib/people-types";
import { listMergeSuggestions, listPersonMediaPreviews } from "../api";
import type { MediaItem } from "@/features/media/components/media-viewer/media-utils";
import { PERSON_PREVIEW_PAGE_SIZE } from "../components/person-preview-paging";

export type PersonMediaItem = MediaItem & {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
};

interface UsePeoplePreviewOptions {
  selectedId: number | null;
  selectedName: string;
}

export function usePeoplePreview({
  selectedId,
  selectedName,
}: UsePeoplePreviewOptions) {
  const [previewMedia, setPreviewMedia] = useState<PersonMediaItem[]>([]);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewLoadingMore, setPreviewLoadingMore] = useState(false);
  const [previewExhausted, setPreviewExhausted] = useState(false);
  const [mergeSuggestions, setMergeSuggestions] = useState<MergeSuggestion[]>(
    [],
  );
  const [mergeSuggestionsLoading, setMergeSuggestionsLoading] = useState(false);
  const selectedIdRef = useRef(selectedId);
  selectedIdRef.current = selectedId;

  useEffect(() => {
    if (!selectedId || !isPlaceholderPersonName(selectedName)) {
      setMergeSuggestions([]);
      setMergeSuggestionsLoading(false);
      return;
    }
    const cancelled = { value: false };
    setMergeSuggestionsLoading(true);
    listMergeSuggestions(selectedId)
      .then((suggestions) => {
        if (cancelled.value) return;
        setMergeSuggestions(suggestions);
      })
      .catch((err) => {
        if (cancelled.value) return;
        console.error({ err, selectedId }, "Merge suggestions fetch failed");
        setMergeSuggestions([]);
      })
      .finally(() => {
        if (!cancelled.value) setMergeSuggestionsLoading(false);
      });
    return () => {
      cancelled.value = true;
    };
  }, [selectedId, selectedName]);

  useEffect(() => {
    if (!selectedId) {
      setPreviewMedia([]);
      setPreviewLoading(false);
      setPreviewLoadingMore(false);
      setPreviewExhausted(false);
      return;
    }
    const cancelled = { value: false };
    setPreviewLoading(true);
    setPreviewLoadingMore(false);
    setPreviewExhausted(false);
    listPersonMediaPreviews(selectedId, {
      limit: PERSON_PREVIEW_PAGE_SIZE,
      offset: 0,
    })
      .then((data) => {
        if (cancelled.value) return;
        setPreviewMedia(data as PersonMediaItem[]);
        setPreviewExhausted(data.length < PERSON_PREVIEW_PAGE_SIZE);
      })
      .catch((err) => {
        if (cancelled.value) return;
        console.error({ err, selectedId }, "Person media preview fetch failed");
        setPreviewMedia([]);
        setPreviewExhausted(true);
      })
      .finally(() => {
        if (!cancelled.value) setPreviewLoading(false);
      });
    return () => {
      cancelled.value = true;
    };
  }, [selectedId]);

  const reloadPreview = useCallback(async () => {
    if (!selectedId) return;
    const requestedId = selectedId;
    try {
      const data = await listPersonMediaPreviews(requestedId, {
        limit: PERSON_PREVIEW_PAGE_SIZE,
        offset: 0,
      });
      if (selectedIdRef.current !== requestedId) return;
      setPreviewMedia(data as PersonMediaItem[]);
      setPreviewExhausted(data.length < PERSON_PREVIEW_PAGE_SIZE);
    } catch (err) {
      if (selectedIdRef.current !== requestedId) return;
      console.error({ err, selectedId }, "Person media preview reload failed");
    }
  }, [selectedId]);

  const loadMorePreview = useCallback(async () => {
    if (!selectedId || previewLoadingMore || previewExhausted) return;
    const requestedId = selectedId;
    setPreviewLoadingMore(true);
    try {
      const next = await listPersonMediaPreviews(requestedId, {
        limit: PERSON_PREVIEW_PAGE_SIZE,
        offset: previewMedia.length,
      });
      if (selectedIdRef.current !== requestedId) return;
      setPreviewExhausted(next.length < PERSON_PREVIEW_PAGE_SIZE);
      setPreviewMedia((prev) => {
        const seen = new Set(prev.map((m) => m.id));
        const appended = (next as PersonMediaItem[]).filter(
          (m) => !seen.has(m.id),
        );
        return [...prev, ...appended];
      });
    } catch (err) {
      if (selectedIdRef.current !== requestedId) return;
      console.error(
        { err, selectedId },
        "Person media preview load more failed",
      );
    } finally {
      if (selectedIdRef.current === requestedId) setPreviewLoadingMore(false);
    }
  }, [selectedId, previewMedia.length, previewLoadingMore, previewExhausted]);

  return {
    previewMedia,
    setPreviewMedia,
    previewLoading,
    previewLoadingMore,
    previewExhausted,
    loadMorePreview,
    reloadPreview,
    mergeSuggestions,
    setMergeSuggestions,
    mergeSuggestionsLoading,
  };
}
