import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import type { CreatePersonResponse } from "@lissner/shared";
import { createPerson } from "../api";
import { peopleQueryKey } from "../lib/people-query-key";

export function useCreatePerson(): (
  name: string,
) => Promise<CreatePersonResponse> {
  const queryClient = useQueryClient();
  return useCallback(
    async (name: string) => {
      const result = await createPerson(name);
      await queryClient.invalidateQueries({ queryKey: peopleQueryKey });
      return result;
    },
    [queryClient],
  );
}
