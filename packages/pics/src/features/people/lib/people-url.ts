export const PEOPLE_SEARCH_QUERY_KEY = "q";
export const PEOPLE_PERSON_QUERY_KEY = "person";

export type PeopleUrlState = {
  q: string | null;
  personId: number | null;
};

const normalizeSearch = (search: string): string =>
  search.startsWith("?") ? search.slice(1) : search;

export function parsePeopleUrlState(search: string): PeopleUrlState {
  const params = new URLSearchParams(normalizeSearch(search));
  const qRaw = params.get(PEOPLE_SEARCH_QUERY_KEY);
  const q = qRaw != null && qRaw.trim() !== "" ? qRaw.trim() : null;
  const personRaw = params.get(PEOPLE_PERSON_QUERY_KEY);
  const personId =
    personRaw != null && /^\d+$/.test(personRaw) ? Number(personRaw) : null;
  return { q, personId };
}

export function readPeopleUrlState(): PeopleUrlState {
  return parsePeopleUrlState(window.location.search);
}

export function applyPeopleUrlState(
  state: PeopleUrlState,
  mode: "replace" | "push" = "replace",
): void {
  const params = new URLSearchParams(window.location.search);

  if (state.q != null && state.q !== "") {
    params.set(PEOPLE_SEARCH_QUERY_KEY, state.q);
  } else {
    params.delete(PEOPLE_SEARCH_QUERY_KEY);
  }

  if (state.personId != null) {
    params.set(PEOPLE_PERSON_QUERY_KEY, String(state.personId));
  } else {
    params.delete(PEOPLE_PERSON_QUERY_KEY);
  }

  const path = window.location.pathname;
  const qs = params.toString();
  const full = qs === "" ? path : `${path}?${qs}`;
  const current = window.location.pathname + window.location.search;
  if (full === current) {
    return;
  }

  if (mode === "push") {
    window.history.pushState({}, "", full);
  } else {
    window.history.replaceState({}, "", full);
  }
}
