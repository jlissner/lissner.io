export const MEDIA_URL_QUERY_KEY = "media";

function normalizeSearch(search: string): string {
  return search.startsWith("?") ? search.slice(1) : search;
}

export function parseMediaIdFromSearchString(search: string): string | null {
  const id = new URLSearchParams(normalizeSearch(search)).get(
    MEDIA_URL_QUERY_KEY,
  );
  return id != null && id !== "" ? id : null;
}

export function searchWithMediaId(search: string, mediaId: string): string {
  const params = new URLSearchParams(normalizeSearch(search));
  params.set(MEDIA_URL_QUERY_KEY, mediaId);
  return params.toString();
}

export function searchWithoutMediaId(search: string): string {
  const params = new URLSearchParams(normalizeSearch(search));
  params.delete(MEDIA_URL_QUERY_KEY);
  return params.toString();
}
