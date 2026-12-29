import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import { errorMessage } from "@/api";
import type { Person } from "../lib/people-types";
import { listPeople } from "../api";
import { shouldClearMissingPerson } from "../lib/people-list-state";
import { peopleQueryKey } from "../lib/people-query-key";

interface UsePeopleListOptions {
  selectedId: number | null;
  setSelectedId: (id: number | null) => void;
}

export function usePeopleList({
  selectedId,
  setSelectedId,
}: UsePeopleListOptions) {
  const query = useQuery({
    queryKey: peopleQueryKey,
    queryFn: listPeople,
    staleTime: 60_000,
  });
  const people = useMemo(() => (query.data ?? []) as Person[], [query.data]);
  const loading = query.isLoading;
  const error =
    query.isError && query.data == null
      ? errorMessage(query.error, "Failed to load people")
      : null;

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
  };
}
