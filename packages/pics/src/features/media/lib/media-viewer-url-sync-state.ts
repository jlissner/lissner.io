/** Open from the URL only when that id is not already on screen. */
export function shouldOpenViewerFromUrl(
  urlId: string | null,
  viewingId: string | null,
): boolean {
  return urlId != null && urlId !== viewingId;
}

export function shouldSkipViewerUrlWrite(skipNextUrlWrite: boolean): boolean {
  return skipNextUrlWrite;
}
