import { useCallback, useState } from "react";
import { MediaViewerContent } from "./media-viewer/media-viewer-content";
import type { MediaItem } from "./media-viewer/media-utils";
import { ModalRoot } from "@/components/ui/modal";

interface MediaViewerProps {
  item: MediaItem | null;
  /** Global index in the result set, or null for a deep link we cannot place. */
  index: number | null;
  totalCount: number;
  onSelectIndex: (index: number) => void;
  onClose: () => void;
  onUpdate?: () => void;
  onDelete?: (id: string) => Promise<void>;
}

/**
 * Navigates by global index rather than by scanning a loaded array, because only
 * the pages around the current item are ever loaded. The gallery keeps the
 * neighbouring pages warm, so stepping never has to wait on a fetch.
 */
export function MediaViewer({
  item,
  index,
  totalCount,
  onSelectIndex,
  onClose,
  onUpdate,
  onDelete,
}: MediaViewerProps) {
  const [taggingMode, setTaggingMode] = useState(false);

  const hasPrev = index != null && index > 0;
  const hasNext = index != null && index < totalCount - 1;

  const goPrev = useCallback(() => {
    if (index != null && index > 0) onSelectIndex(index - 1);
  }, [index, onSelectIndex]);

  const goNext = useCallback(() => {
    if (index != null && index < totalCount - 1) onSelectIndex(index + 1);
  }, [index, totalCount, onSelectIndex]);

  const handleClose = useCallback(() => {
    setTaggingMode(false);
    onClose();
  }, [onClose]);

  if (!item) {
    if (taggingMode) setTaggingMode(false);
    return null;
  }

  return (
    <ModalRoot onBackdropClick={handleClose} className="viewer-overlay">
      <MediaViewerContent
        key={item.id}
        item={item}
        hasPrev={hasPrev}
        hasNext={hasNext}
        goPrev={goPrev}
        goNext={goNext}
        taggingMode={taggingMode}
        setTaggingMode={setTaggingMode}
        onClose={handleClose}
        onUpdate={onUpdate}
        onDelete={onDelete}
      />
    </ModalRoot>
  );
}
