import { useQuery } from "@tanstack/react-query";
import { getGalleryTimelineDays } from "../api";
import { galleryScopeKey, type GalleryScope } from "../lib/gallery-scope";

const TIMELINE_QUERY_ROOT = ["media", "timeline-days"] as const;

/** Every manifest query, for invalidation after a mutation changes day counts. */
export const galleryTimelineRootKey = (): readonly unknown[] =>
  TIMELINE_QUERY_ROOT;

/**
 * Day counts for the entire result set. This is what makes the gallery's scroll
 * geometry exact: row heights and the index of every date are known before a
 * single item loads, so a month jump needs no fetch to position itself.
 */
export function useGalleryTimeline(scope: GalleryScope) {
  const query = useQuery({
    queryKey: [...TIMELINE_QUERY_ROOT, galleryScopeKey(scope)],
    queryFn: () => getGalleryTimelineDays(scope),
    staleTime: 30_000,
  });

  return {
    days: query.data?.days ?? [],
    total: query.data?.total ?? 0,
    loading: query.isLoading,
    error: query.error,
  };
}
