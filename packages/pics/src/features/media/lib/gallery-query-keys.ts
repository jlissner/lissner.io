const PAGE_QUERY_ROOT = ["media", "page"] as const;
const TIMELINE_QUERY_ROOT = ["media", "timeline-days"] as const;

/** Every page query, for invalidation after a mutation. */
export const galleryPagesRootKey = (): readonly unknown[] => PAGE_QUERY_ROOT;

/** Every manifest query, for invalidation after a mutation changes day counts. */
export const galleryTimelineRootKey = (): readonly unknown[] =>
  TIMELINE_QUERY_ROOT;
