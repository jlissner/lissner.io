import { type PageId, pathToPage } from "./nav";

const HOME_QUERY_KEYS = ["q", "sort", "person", "media"] as const;

const PEOPLE_QUERY_KEYS = ["q", "person"] as const;

const PAGE_QUERY_KEYS: Record<PageId, readonly string[]> = {
  home: HOME_QUERY_KEYS,
  people: PEOPLE_QUERY_KEYS,
  admin: [],
};

const normalizeSearch = (search: string): string =>
  search.startsWith("?") ? search.slice(1) : search;

/** Query string to use when switching nav pages (drops other pages’ params). */
export function filterSearchForPageNavigation(
  targetPage: PageId,
  currentPage: PageId,
  search: string,
): string | undefined {
  if (targetPage !== currentPage) {
    return undefined;
  }

  const params = new URLSearchParams(normalizeSearch(search));
  const allowed = new Set(PAGE_QUERY_KEYS[targetPage]);
  const out = new URLSearchParams();

  for (const key of params.keys()) {
    if (!allowed.has(key)) continue;
    const value = params.get(key);
    if (value != null && value !== "") {
      out.set(key, value);
    }
  }

  const qs = out.toString();
  return qs === "" ? undefined : qs;
}

export function searchStringForPageNav(targetPage: PageId): string | undefined {
  return filterSearchForPageNavigation(
    targetPage,
    pathToPage(window.location.pathname),
    window.location.search,
  );
}
