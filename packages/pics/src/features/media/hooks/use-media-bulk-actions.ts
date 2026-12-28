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
  clearSelection: () => void;
  setToolbarError: Dispatch<SetStateAction<string | null>>;
}

export function useMediaBulkActions({
  invalidateGallery,
  resolveItems,
  selected,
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
    async (ids: string[]) => {
      for (const id of ids) {
        await deleteMediaById(id);
      }
      invalidateGallery();
    },
    [invalidateGallery],
  );

  const handleBulkIndex = useCallback(
    async (ids: string[]) => {
      setToolbarError(null);
      try {
        await runBulkIndex(ids);
      } catch (err) {
        setToolbarError(errorMessage(err, "Index failed"));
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
    const files = resolveItems(Array.from(selected)).map((item) => ({
      mediaId: item.id,
      filename: item.originalName,
    }));
    downloadMediaFiles(files);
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
      await handleBulkDelete(ids);
      clearSelection();
    } finally {
      setBulkAction("idle");
    }
  }, [confirm, selected, handleBulkDelete, clearSelection]);

  const handleBulkIndexWrapped = useCallback(async () => {
    const ids = Array.from(selected);
    if (!ids.length) return;
    setBulkAction("indexing");
    try {
      await handleBulkIndex(ids);
      clearSelection();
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
