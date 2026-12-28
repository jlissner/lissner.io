import { useCallback, useState } from "react";
import { errorMessage } from "@/api";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { postRotateMedia90 } from "@/features/media/api";
import { useInvalidateMediaViewerItem } from "@/features/media/hooks/use-media-viewer-queries";
import { downloadMediaFile } from "@/features/media/lib/download-media-file";
import type { MediaItem } from "./media-utils";

interface UseMediaViewerFileActionsOptions {
  item: MediaItem;
  onClose: () => void;
  onUpdate?: () => void;
  onDelete?: (id: string) => Promise<void>;
}

export function useMediaViewerFileActions({
  item,
  onClose,
  onUpdate,
  onDelete,
}: UseMediaViewerFileActionsOptions) {
  const { confirm } = useConfirm();
  const invalidateItem = useInvalidateMediaViewerItem();
  const [previewRev, setPreviewRev] = useState(0);
  const [rotating, setRotating] = useState(false);
  const [rotateError, setRotateError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleRotate90 = useCallback(async () => {
    setRotateError(null);
    setRotating(true);
    try {
      await postRotateMedia90(item.id);
      setPreviewRev((n) => n + 1);
      await invalidateItem(item.id);
      onUpdate?.();
    } catch (err) {
      setRotateError(errorMessage(err, "Could not rotate image"));
    } finally {
      setRotating(false);
    }
  }, [invalidateItem, item.id, onUpdate]);

  const handleDelete = useCallback(async () => {
    if (!onDelete) return;
    const accepted = await confirm({
      message: `Move “${item.originalName}” to the recycle bin? An admin can restore it later.`,
      title: "Move to recycle bin",
      confirmLabel: "Move",
      variant: "danger",
    });
    if (!accepted) return;
    setDeleteError(null);
    setDeleting(true);
    try {
      await onDelete(item.id);
      onClose();
    } catch (err) {
      setDeleteError(errorMessage(err, "Could not delete file"));
    } finally {
      setDeleting(false);
    }
  }, [confirm, item.id, item.originalName, onClose, onDelete]);

  const handleDownload = useCallback(() => {
    downloadMediaFile(item.id, item.originalName);
  }, [item.id, item.originalName]);

  return {
    previewRev,
    rotating,
    rotateError,
    deleting,
    deleteError,
    handleRotate90,
    handleDelete,
    handleDownload,
  };
}
