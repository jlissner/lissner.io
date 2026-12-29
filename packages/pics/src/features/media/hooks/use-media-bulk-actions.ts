import {
  useCallback,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import { errorMessage } from "@/api";
import { useConfirm } from "@/components/ui/confirm-dialog";
import type { MediaItem } from "@/features/media/components/media-viewer/media-utils";
import { downloadMediaFiles } from "../lib/download-media-file";
import { deleteMediaById, runBulkIndex, triggerIndex } from "../api";

interface UseMediaBulkActionsOptions {
  invalidateGallery: () => void;
  resolveItems: (ids: string[]) => MediaItem[];
  selected: Set<string>;
  setSelected: Dispatch<SetStateAction<Set<string>>>;
  clearSelection: () => void;
  setToolbarError: Dispatch<SetStateAction<string | null>>;
}

const failedIdsFromSettled = (
  ids: string[],
  results: PromiseSettledResult<unknown>[],
): string[] => ids.filter((_, index) => results[index]?.status === "rejected");

export function useMediaBulkActions({
  invalidateGallery,
  resolveItems,
  selected,
  setSelected,
  clearSelection,
  setToolbarError,
}: UseMediaBulkActionsOptions) {
  const { confirm } = useConfirm();
  const [bulkAction, setBulkAction] = useState<
    "idle" | "deleting" | "indexing"
  >("idle");

  const handleDelete = useCallback(
    async (id: string) => {
      await deleteMediaById(id);
      invalidateGallery();
    },
    [invalidateGallery],
  );

  const handleBulkDelete = useCallback(
    async (ids: string[]): Promise<string[]> => {
      const results = await Promise.allSettled(
        ids.map((id) => deleteMediaById(id)),
      );
      invalidateGallery();
      return failedIdsFromSettled(ids, results);
    },
    [invalidateGallery],
  );

  const handleBulkIndex = useCallback(
    async (ids: string[]): Promise<boolean> => {
      setToolbarError(null);
      try {
        await runBulkIndex(ids);
        return true;
      } catch (err) {
        setToolbarError(errorMessage(err, "Index failed"));
        return false;
      }
    },
    [setToolbarError],
  );

  const handleIndex = useCallback(
    async (force = false) => {
      setToolbarError(null);
      try {
        const data = await triggerIndex(force);
        if (data.started !== true)
          setToolbarError(data.error ?? "Indexing failed");
      } catch (err) {
        setToolbarError(errorMessage(err, "Indexing failed"));
      }
    },
    [setToolbarError],
  );

  const handleBulkDownload = useCallback(() => {
    const ids = Array.from(selected);
    const resolved = new Map(
      resolveItems(ids).map((item) => [item.id, item.originalName]),
    );
    downloadMediaFiles(
      ids.map((id) => ({
        mediaId: id,
        filename: resolved.get(id) ?? id,
      })),
    );
  }, [selected, resolveItems]);

  const handleBulkDeleteWrapped = useCallback(async () => {
    const ids = Array.from(selected);
    if (!ids.length) return;
    const accepted = await confirm({
      message: `Move ${ids.length} file(s) to the recycle bin? An admin can restore them later.`,
      title: "Move to recycle bin",
      confirmLabel: "Move",
      variant: "danger",
    });
    if (!accepted) return;
    setBulkAction("deleting");
    try {
      const failedIds = await handleBulkDelete(ids);
      if (failedIds.length === 0) {
        clearSelection();
        return;
      }
      setSelected(new Set(failedIds));
      setToolbarError(
        `Moved ${ids.length - failedIds.length}; ${failedIds.length} failed`,
      );
    } catch (err) {
      setToolbarError(errorMessage(err, "Bulk delete failed"));
    } finally {
      setBulkAction("idle");
    }
  }, [
    confirm,
    selected,
    handleBulkDelete,
    clearSelection,
    setSelected,
    setToolbarError,
  ]);

  const handleBulkIndexWrapped = useCallback(async () => {
    const ids = Array.from(selected);
    if (!ids.length) return;
    setBulkAction("indexing");
    try {
      const ok = await handleBulkIndex(ids);
      if (ok) clearSelection();
    } finally {
      setBulkAction("idle");
    }
  }, [selected, handleBulkIndex, clearSelection]);

  return {
    handleDelete,
    handleBulkDelete,
    handleBulkIndex,
    handleIndex,
    handleBulkDownload,
    handleBulkDeleteWrapped,
    handleBulkIndexWrapped,
    bulkAction,
  };
}
