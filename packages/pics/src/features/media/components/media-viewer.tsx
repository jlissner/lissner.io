import { useCallback, useEffect, useState } from "react";
import { isText } from "./media-viewer/media-utils";
import { MediaViewerContent } from "./media-viewer/media-viewer-content";
import type { MediaItem } from "./media-viewer/media-utils";
import { apiFetch } from "@/api";
import { ModalPanel, ModalRoot } from "@/components/ui/modal";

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
  const [textContent, setTextContent] = useState<string | null>(null);
  const [textError, setTextError] = useState<string | null>(null);
  const [taggingMode, setTaggingMode] = useState(false);

  const hasPrev = index != null && index > 0;
  const hasNext = index != null && index < totalCount - 1;

  const goPrev = useCallback(() => {
    if (index != null && index > 0) onSelectIndex(index - 1);
  }, [index, onSelectIndex]);

  const goNext = useCallback(() => {
    if (index != null && index < totalCount - 1) onSelectIndex(index + 1);
  }, [index, totalCount, onSelectIndex]);

  useEffect(() => {
    if (!item) return;
    if (isText(item.mimeType, item.originalName)) {
      apiFetch(`/media/${item.id}/content`)
        .then((res) =>
          res.ok ? res.text() : Promise.reject(new Error("Failed to load")),
        )
        .then(setTextContent)
        .catch((err) => {
          console.error(
            { err, mediaId: item.id },
            "Media viewer text content load failed",
          );
          setTextError("Could not load content");
        });
    } else {
      setTextContent(null);
      setTextError(null);
    }
  }, [item]);

  if (!item) return null;

  return (
    <ModalRoot onBackdropClick={onClose} className="viewer-overlay">
      <ModalPanel
        onEscape={onClose}
        aria-label={`Media viewer: ${item.originalName}`}
        className="viewer-overlay__panel"
      >
        <MediaViewerContent
          item={item}
          hasPrev={hasPrev}
          hasNext={hasNext}
          goPrev={goPrev}
          goNext={goNext}
          textContent={textContent}
          textError={textError}
          taggingMode={taggingMode}
          setTaggingMode={setTaggingMode}
          onClose={onClose}
          onUpdate={onUpdate}
          onDelete={onDelete}
        />
      </ModalPanel>
    </ModalRoot>
  );
}
