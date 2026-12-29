import { useCallback, useEffect, useMemo, useState } from "react";
import { errorMessage } from "@/api";
import type { Person } from "./people-types";
import { listPeople } from "../api";
import { shouldClearMissingPerson } from "../lib/people-list-state";

interface UsePeopleListOptions {
  selectedId: number | null;
  setSelectedId: (id: number | null) => void;
}

export function usePeopleList({
  selectedId,
  setSelectedId,
}: UsePeopleListOptions) {
  const [people, setPeople] = useState<Person[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPeople = useCallback(async (options?: { silent?: boolean }) => {
    const silent = options?.silent === true;
    if (!silent) setLoading(true);
    try {
      setPeople((await listPeople()) as Person[]);
      setError(null);
    } catch (err) {
      setError(errorMessage(err, "Failed to load people"));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchPeople();
  }, [fetchPeople]);

  useEffect(() => {
    if (
      shouldClearMissingPerson({
        loading,
        loadFailed: error != null,
        selectedId,
        people,
      })
    ) {
      setSelectedId(null);
    }
  }, [loading, error, people, selectedId, setSelectedId]);

  const selectedPerson = useMemo(
    () => people.find((person) => person.id === selectedId) ?? null,
    [people, selectedId],
  );
  const selectedName = selectedPerson?.name ?? "";

  return {
    people,
    loading,
    error,
    selectedId,
    setSelectedId,
    selectedPerson,
    selectedName,
    fetchPeople,
  };
}
