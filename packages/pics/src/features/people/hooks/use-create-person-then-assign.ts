import { useState } from "react";
import { resolvePersonSelectId } from "../lib/resolve-person-select";
import { useCreatePerson } from "./use-create-person";

export function useCreatePersonThenAssign(
  onAssign: (personId: number) => void,
): {
  creating: boolean;
  error: string | null;
  handleChange: (value: number | { createName: string }) => Promise<void>;
} {
  const createPerson = useCreatePerson();
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = async (
    value: number | { createName: string },
  ): Promise<void> => {
    if (typeof value === "number") {
      onAssign(value);
      return;
    }
    setCreating(true);
    setError(null);
    try {
      onAssign(await resolvePersonSelectId(value, createPerson));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create person");
    } finally {
      setCreating(false);
    }
  };

  return { creating, error, handleChange };
}
