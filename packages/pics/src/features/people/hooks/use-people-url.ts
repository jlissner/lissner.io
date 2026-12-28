import { useCallback, useEffect, useState } from "react";
import {
  applyPeopleUrlState,
  readPeopleUrlState,
  type PeopleUrlState,
} from "../lib/people-url";

type PeopleUrlPatch = Partial<{
  q: string | null;
  personId: number | null;
}>;

const normalizePatch = (patch: PeopleUrlPatch): PeopleUrlPatch => {
  if (!("q" in patch)) {
    return patch;
  }
  const trimmed = patch.q?.trim() ?? "";
  return { ...patch, q: trimmed === "" ? null : trimmed };
};

export function usePeopleUrl(): {
  q: string | null;
  personId: number | null;
  setQ: (q: string | null) => void;
  setPersonId: (personId: number | null) => void;
} {
  const [state, setState] = useState<PeopleUrlState>(readPeopleUrlState);

  useEffect(() => {
    const sync = (): void => {
      setState(readPeopleUrlState());
    };
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  const patch = useCallback((rawPatch: PeopleUrlPatch) => {
    const current = readPeopleUrlState();
    const patchNorm = normalizePatch(rawPatch);
    const next: PeopleUrlState = {
      q: patchNorm.q !== undefined ? (patchNorm.q ?? null) : current.q,
      personId:
        patchNorm.personId !== undefined
          ? patchNorm.personId
          : current.personId,
    };
    applyPeopleUrlState(next);
    setState(next);
  }, []);

  const setQ = useCallback(
    (q: string | null) => {
      patch({ q });
    },
    [patch],
  );

  const setPersonId = useCallback(
    (personId: number | null) => {
      patch({ personId });
    },
    [patch],
  );

  return {
    q: state.q,
    personId: state.personId,
    setQ,
    setPersonId,
  };
}
