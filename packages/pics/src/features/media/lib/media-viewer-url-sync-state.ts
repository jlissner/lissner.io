export type ViewerUrlWrite =
  | { type: "none" }
  | { type: "push"; mediaId: string }
  | { type: "replace"; mediaId: string };

/** Open from the URL only when that id is not already on screen. */
export function shouldOpenViewerFromUrl(
  urlId: string | null,
  viewingId: string | null,
): boolean {
  return urlId != null && urlId !== viewingId;
}

/**
 * Viewing id owns the URL after the viewer is open.
 * A null viewing id does not clear a deep link on first paint.
 */
export function viewerUrlWriteFromViewingId(
  viewingId: string | null,
  urlId: string | null,
): ViewerUrlWrite {
  if (viewingId == null || urlId === viewingId) return { type: "none" };
  if (urlId == null) return { type: "push", mediaId: viewingId };
  return { type: "replace", mediaId: viewingId };
}
