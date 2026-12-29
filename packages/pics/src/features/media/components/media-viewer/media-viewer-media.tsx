import { useRef, type RefObject } from "react";
import { prependApiUrl } from "@/api";
import { useMediaTextContentQuery } from "@/features/media/hooks/use-media-viewer-queries";
import type { FaceBox, TaggedFace } from "../../lib/media-viewer-types";
import { InlineAssignBar } from "./inline-assign-bar";
import { MediaViewerFaceOverlay } from "./media-viewer-face-overlay";
import { MediaViewerReassignModal } from "./media-viewer-reassign-modal";
import {
  isPdf,
  isPixelMotionPhotoBasename,
  isText,
  isVideo,
  type MediaItem,
} from "./media-utils";
import { PixelMpOrImageVideoPreview } from "./pixel-mp-preview";
import { useViewerGestures } from "./use-viewer-gestures";
import {
  hasMotionCompanion,
  isMediaPreviewUnavailable,
} from "./viewer-media-state";
import type { ViewerImageLayout } from "./viewer-image-layout";
import { ViewerStillImageFrame } from "./viewer-still-image-frame";

interface MediaViewerMediaProps {
  item: MediaItem;
  imgRef: RefObject<HTMLImageElement | null>;
  previewUrl: string;
  motionPairView: "video" | "still";
  isRegularStillImage: boolean;
  isPixelStillImage: boolean;
  imageClassName: string;
  canOpenFullscreen: boolean;
  taggingMode: boolean;
  canTagFaces: boolean;
  faces: { detected: FaceBox[]; tagged: TaggedFace[] } | null;
  facesLoading: boolean;
  facesError: string | null;
  showDetectedFaces: boolean;
  imageLayout: ViewerImageLayout | null;
  assigningFace: FaceBox | null;
  reassigningFace: TaggedFace | null;
  people: Array<{ id: number; name: string }>;
  gesturesEnabled: boolean;
  hasPrev: boolean;
  hasNext: boolean;
  goPrev: () => void;
  goNext: () => void;
  onImageClick: (e: React.MouseEvent) => void;
  onOpenFullscreen: () => void;
  onPixelSwitchToVideo: () => void;
  onAssigningFaceChange: (face: FaceBox | null) => void;
  onReassigningFaceChange: (face: TaggedFace | null) => void;
  onAssignFace: (personId: number | "new") => void;
  onReassignFace: (action: number | "new" | "remove") => void;
  onDismissAutoTagged: (personId: number) => void;
  onConfirmAutoTagged: (personId: number) => void;
}

function textPreviewBody(
  textError: string | null,
  textContent: string | undefined,
): string {
  if (textError) return textError;
  return textContent ?? "Loading…";
}

export function MediaViewerMedia({
  item,
  imgRef,
  previewUrl,
  motionPairView,
  isRegularStillImage,
  isPixelStillImage,
  imageClassName,
  canOpenFullscreen,
  taggingMode,
  canTagFaces,
  faces,
  facesLoading,
  facesError,
  showDetectedFaces,
  imageLayout,
  assigningFace,
  reassigningFace,
  people,
  gesturesEnabled,
  hasPrev,
  hasNext,
  goPrev,
  goNext,
  onImageClick,
  onOpenFullscreen,
  onPixelSwitchToVideo,
  onAssigningFaceChange,
  onReassigningFaceChange,
  onAssignFace,
  onReassignFace,
  onDismissAutoTagged,
  onConfirmAutoTagged,
}: MediaViewerMediaProps) {
  const swipeRef = useRef<HTMLDivElement>(null);
  const pixelMp = isPixelMotionPhotoBasename(item.originalName);
  const textItem = isText(item.mimeType, item.originalName);
  const hasMotionPair = hasMotionCompanion(item.motionCompanionId);
  const motionVideoUrl = hasMotionPair
    ? prependApiUrl(`/media/${item.motionCompanionId}/preview`)
    : "";
  const textQuery = useMediaTextContentQuery(item.id, textItem);
  const textError = textQuery.isError ? "Could not load content" : null;

  useViewerGestures(swipeRef, {
    enabled: gesturesEnabled,
    onPrev: hasPrev ? goPrev : null,
    onNext: hasNext ? goNext : null,
  });

  const stillFaceOverlay =
    taggingMode && canTagFaces && imageLayout ? (
      <MediaViewerFaceOverlay
        imgRef={imgRef}
        naturalWidth={imageLayout.naturalWidth}
        naturalHeight={imageLayout.naturalHeight}
        faces={faces}
        assigningFace={assigningFace}
        onAssigningFaceChange={onAssigningFaceChange}
        showDetected={showDetectedFaces}
        onDismissAutoTagged={onDismissAutoTagged}
        onConfirmAutoTagged={onConfirmAutoTagged}
      />
    ) : null;

  const openFullscreenIfAllowed = (): void => {
    if (canOpenFullscreen) onOpenFullscreen();
  };

  return (
    <div ref={swipeRef} className="viewer-content__media">
      <p className="viewer-content__filename">{item.originalName}</p>
      {hasMotionPair && motionPairView === "video" && (
        <video
          key={motionVideoUrl}
          controls
          autoPlay
          playsInline
          className="viewer-content__video"
        >
          <source src={motionVideoUrl} />
        </video>
      )}
      {isRegularStillImage && (
        <ViewerStillImageFrame faceOverlay={stillFaceOverlay}>
          <img
            ref={imgRef}
            src={previewUrl}
            alt={item.originalName}
            className={imageClassName}
            onClick={onImageClick}
            onDoubleClick={openFullscreenIfAllowed}
          />
        </ViewerStillImageFrame>
      )}
      {isPixelStillImage && (
        <ViewerStillImageFrame faceOverlay={stillFaceOverlay}>
          <PixelMpOrImageVideoPreview
            key={previewUrl}
            src={previewUrl}
            alt={item.originalName}
            imgRef={imgRef}
            imgClassName={imageClassName}
            onImgClick={onImageClick}
            onImgDoubleClick={openFullscreenIfAllowed}
            onSwitchToVideo={onPixelSwitchToVideo}
          />
        </ViewerStillImageFrame>
      )}
      {taggingMode && facesLoading && (
        <p
          style={{
            color: "var(--color-text-muted)",
            marginTop: 8,
            fontSize: "0.875rem",
          }}
        >
          Detecting faces…
        </p>
      )}
      {taggingMode && facesError && (
        <p
          role="alert"
          style={{
            color: "var(--color-danger)",
            marginTop: 8,
            fontSize: "0.875rem",
          }}
        >
          {facesError}
        </p>
      )}
      {assigningFace && imageLayout && (
        <InlineAssignBar
          box={assigningFace}
          layout={imageLayout}
          people={people}
          onAssign={onAssignFace}
          onCancel={() => onAssigningFaceChange(null)}
        />
      )}
      {reassigningFace && (
        <MediaViewerReassignModal
          reassigningFace={reassigningFace}
          people={people}
          onReassign={onReassignFace}
          onCancel={() => onReassigningFaceChange(null)}
        />
      )}
      {isVideo(item.mimeType) && (
        <video
          key={previewUrl}
          controls
          autoPlay
          playsInline
          className="viewer-content__video"
        >
          <source src={previewUrl} type={item.mimeType} />
        </video>
      )}
      {isPdf(item.mimeType) && (
        <iframe
          src={prependApiUrl(`/media/${item.id}/preview`)}
          title={item.originalName}
          style={{
            width: "min(90vw, 900px)",
            height: "85vh",
            border: "1px solid var(--color-border)",
            borderRadius: 8,
            background: "var(--color-bg-elevated)",
          }}
        />
      )}
      {textItem && (
        <pre
          style={{
            backgroundColor: "var(--color-bg-elevated)",
            color: "var(--color-text)",
            border: "1px solid var(--color-border)",
            padding: 24,
            borderRadius: 8,
            maxWidth: "90vw",
            maxHeight: "80vh",
            overflow: "auto",
            textAlign: "left",
            fontSize: "0.875rem",
            lineHeight: 1.5,
          }}
        >
          {textPreviewBody(textError, textQuery.data)}
        </pre>
      )}
      {isMediaPreviewUnavailable(item.mimeType, item.originalName, pixelMp) && (
        <p style={{ color: "var(--color-text-muted)" }}>
          Preview not available.{" "}
          <a
            href={prependApiUrl(`/media/${item.id}`)}
            download={item.originalName}
            style={{ color: "var(--color-primary)" }}
          >
            Download
          </a>
        </p>
      )}
    </div>
  );
}
