import { useEffect } from "react";

interface UseMediaViewerKeyboardOptions {
  fullscreen: boolean;
  assigningFace: unknown;
  reassigningFace: unknown;
  videoTaggingOpen: boolean;
  confirmOpen: boolean;
  hasPrev: boolean;
  hasNext: boolean;
  goPrev: () => void;
  goNext: () => void;
}

function isTypingTarget(target: HTMLElement | null): boolean {
  const tag = target?.tagName?.toLowerCase();
  return (
    tag === "input" ||
    tag === "textarea" ||
    target?.getAttribute("contenteditable") === "true"
  );
}

export function useMediaViewerKeyboard({
  fullscreen,
  assigningFace,
  reassigningFace,
  videoTaggingOpen,
  confirmOpen,
  hasPrev,
  hasNext,
  goPrev,
  goNext,
}: UseMediaViewerKeyboardOptions) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (isTypingTarget(document.activeElement as HTMLElement | null)) return;
      const navBlocked =
        assigningFace ||
        reassigningFace ||
        fullscreen ||
        videoTaggingOpen ||
        confirmOpen;
      if (navBlocked) return;
      if (e.key === "ArrowLeft" && hasPrev) goPrev();
      if (e.key === "ArrowRight" && hasNext) goNext();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [
    fullscreen,
    assigningFace,
    reassigningFace,
    videoTaggingOpen,
    confirmOpen,
    hasPrev,
    hasNext,
    goPrev,
    goNext,
  ]);
}
