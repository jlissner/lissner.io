import { useCallback, useEffect, useMemo, useState } from "react";
import type { Person } from "./people-types";
import { listPeople } from "../api";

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

  const fetchPeople = useCallback(async (options?: { silent?: boolean }) => {
    const silent = options?.silent === true;
    if (!silent) setLoading(true);
    try {
      setPeople((await listPeople()) as Person[]);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPeople();
  }, [fetchPeople]);

  useEffect(() => {
    if (loading || selectedId == null) return;
    if (!people.some((person) => person.id === selectedId)) {
      setSelectedId(null);
    }
  }, [loading, people, selectedId, setSelectedId]);

  const selectedPerson = useMemo(
    () => people.find((person) => person.id === selectedId) ?? null,
    [people, selectedId],
  );
  const selectedName = selectedPerson?.name ?? "";

  return {
    people,
    loading,
    selectedId,
    setSelectedId,
    selectedPerson,
    selectedName,
    fetchPeople,
  };
}
