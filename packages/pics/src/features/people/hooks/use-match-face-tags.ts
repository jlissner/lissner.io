import { useEffect, useState } from "react";
import type { PersonMediaPreviewItem } from "@lissner/shared";
import { listPersonMediaPreviews } from "../api";
import { collectPersonFaceTags } from "../lib/match-face-tags";

export function useMatchFaceTags(personId: number | null): {
  faces: PersonMediaPreviewItem[];
  loading: boolean;
  failed: boolean;
  reload: () => Promise<PersonMediaPreviewItem[]>;
} {
  const [faces, setFaces] = useState<PersonMediaPreviewItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (personId == null) {
      setFaces([]);
      setLoading(false);
      setFailed(false);
      return;
    }
    const cancelled = { value: false };
    setFaces([]);
    setLoading(true);
    setFailed(false);
    collectPersonFaceTags(personId, listPersonMediaPreviews)
      .then((items) => {
        if (cancelled.value) return;
        setFaces(items);
      })
      .catch(() => {
        if (cancelled.value) return;
        setFaces([]);
        setFailed(true);
      })
      .finally(() => {
        if (!cancelled.value) setLoading(false);
      });
    return () => {
      cancelled.value = true;
    };
  }, [personId]);

  const reload = async (): Promise<PersonMediaPreviewItem[]> => {
    if (personId == null) return [];
    const items = await collectPersonFaceTags(
      personId,
      listPersonMediaPreviews,
    );
    setFaces(items);
    setFailed(false);
    return items;
  };

  return { faces, loading, failed, reload };
}
