import { useCallback, useRef, useState } from "react";
import { ModalPanel } from "@/components/ui/modal";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { useInvalidateMediaViewerItem } from "@/features/media/hooks/use-media-viewer-queries";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { FullscreenImage } from "./fullscreen-image";
import { MediaViewerActions } from "./media-viewer-actions";
import { MediaViewerDetailsPane } from "./media-viewer-details-pane";
import { resolveViewerEscape } from "./media-viewer-escape";
import { MediaViewerMedia } from "./media-viewer-media";
import { MediaViewerNav } from "./media-viewer-nav";
import { MediaViewerVideoTaggingModal } from "./media-viewer-video-tagging-modal";
import {
  isPixelMotionPhotoBasename,
  isVideo,
  mediaContentUrls,
  type MediaItem,
} from "./media-utils";
import { useMediaViewerFaces } from "./use-media-viewer-faces";
import { useMediaViewerFileActions } from "./use-media-viewer-file-actions";
import { useMediaViewerImageClick } from "./use-media-viewer-image-click";
import { useMediaViewerKeyboard } from "./use-media-viewer-keyboard";
import { useViewerImageLayout } from "./use-viewer-image-layout";
import {
  deriveStillImageView,
  hasMotionCompanion,
  stillImageActionFlags,
  viewerImageClassName,
} from "./viewer-media-state";

interface MediaViewerContentProps {
  item: MediaItem;
  hasPrev: boolean;
  hasNext: boolean;
  goPrev: () => void;
  goNext: () => void;
  taggingMode: boolean;
  setTaggingMode: (fn: (prev: boolean) => boolean) => void;
  onClose: () => void;
  onUpdate?: () => void;
  onDelete?: (id: string) => Promise<void>;
}

export function MediaViewerContent({
  item,
  hasPrev,
  hasNext,
  goPrev,
  goNext,
  taggingMode,
  setTaggingMode,
  onClose,
  onUpdate,
  onDelete,
}: MediaViewerContentProps) {
  const { confirmOpen } = useConfirm();
  const invalidateItem = useInvalidateMediaViewerItem();
  const imgRef = useRef<HTMLImageElement>(null);
  const pixelMp = isPixelMotionPhotoBasename(item.originalName);
  const hasMotionPair = hasMotionCompanion(item.motionCompanionId);
  const [pixelIsVideo, setPixelIsVideo] = useState(false);
  const [motionPairView, setMotionPairView] = useState<"video" | "still">(
    "video",
  );
  const [showDetectedFaces, setShowDetectedFaces] = useState(true);
  const [detailsOpen, setDetailsOpen] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [videoTaggingOpen, setVideoTaggingOpen] = useState(false);

  const isMobile = useIsMobile();

  const {
    previewRev,
    rotating,
    rotateError,
    deleting,
    deleteError,
    handleRotate90,
    handleDelete,
    handleDownload,
  } = useMediaViewerFileActions({ item, onClose, onUpdate, onDelete });

  const { preview: previewUrl, full: fullResUrl } = mediaContentUrls(
    item.id,
    previewRev,
  );

  const {
    faces,
    facesLoading,
    facesError,
    assigningFace,
    setAssigningFace,
    reassigningFace,
    setReassigningFace,
    people,
    handleAssignFace,
    handleReassignFace,
    handleDismissAutoTagged,
    handleConfirmAutoTagged,
  } = useMediaViewerFaces({
    mediaId: item.id,
    taggingMode,
    mimeType: item.mimeType,
    onUpdate,
  });

  const handleVideoTaggingChanged = useCallback(() => {
    void invalidateItem(item.id);
    onUpdate?.();
  }, [invalidateItem, item.id, onUpdate]);

  const handleImageClick = useMediaViewerImageClick(
    imgRef,
    faces,
    taggingMode,
    showDetectedFaces,
    setAssigningFace,
    setReassigningFace,
  );

  const handleEscape = (): void => {
    const action = resolveViewerEscape({
      videoTaggingOpen,
      fullscreen,
      assigningFace,
      reassigningFace,
    });
    if (action === "videoTagging") {
      setVideoTaggingOpen(false);
      return;
    }
    if (action === "fullscreen") {
      setFullscreen(false);
      return;
    }
    if (action === "assign") {
      setAssigningFace(null);
      return;
    }
    if (action === "reassign") {
      setReassigningFace(null);
      return;
    }
    onClose();
  };

  useMediaViewerKeyboard({
    fullscreen,
    assigningFace,
    reassigningFace,
    videoTaggingOpen,
    confirmOpen,
    hasPrev,
    hasNext,
    goPrev,
    goNext,
  });

  const { isRegularStillImage, isPixelStillImage, isItemImage, canTagFaces } =
    deriveStillImageView({
      mimeType: item.mimeType,
      originalName: item.originalName,
      pixelMp,
      pixelIsVideo,
      hasMotionPair,
      motionPairView,
    });

  const imageLayout = useViewerImageLayout(
    imgRef,
    `${previewUrl}:${isRegularStillImage}:${isPixelStillImage}`,
  );

  const { canOpenFullscreen, canRotateImage } = stillImageActionFlags({
    isItemImage,
    taggingMode,
    assigningFace,
    reassigningFace,
    hasMotionPair,
    deleting,
  });

  const gesturesEnabled =
    isMobile &&
    !taggingMode &&
    !fullscreen &&
    !assigningFace &&
    !reassigningFace &&
    !videoTaggingOpen &&
    !confirmOpen;

  return (
    <ModalPanel
      onEscape={handleEscape}
      aria-label={`Media viewer: ${item.originalName}`}
      className="viewer-overlay__panel"
    >
      <div onClick={(e) => e.stopPropagation()} className="viewer-content">
        {fullscreen && (
          <FullscreenImage
            src={fullResUrl}
            alt={item.originalName}
            onClose={() => setFullscreen(false)}
          />
        )}
        <MediaViewerNav
          hasPrev={hasPrev}
          hasNext={hasNext}
          goPrev={goPrev}
          goNext={goNext}
        />
        <MediaViewerActions
          hasMotionPair={hasMotionPair}
          motionPairView={motionPairView}
          onShowStill={() => setMotionPairView("still")}
          onShowMotion={() => {
            setMotionPairView("video");
            setTaggingMode(() => false);
          }}
          canTagFaces={canTagFaces}
          taggingMode={taggingMode}
          onToggleTagging={() => setTaggingMode((p) => !p)}
          canRotateImage={canRotateImage}
          rotating={rotating}
          onRotate={() => void handleRotate90()}
          showDetectedFaces={showDetectedFaces}
          onToggleDetections={setShowDetectedFaces}
          isVideoType={isVideo(item.mimeType)}
          onOpenVideoTagging={() => setVideoTaggingOpen(true)}
          onClose={onClose}
          rotateError={rotateError}
          showDetailsToggle={isMobile}
          detailsOpen={detailsOpen}
          onToggleDetails={() => setDetailsOpen((o) => !o)}
          canFullscreen={canOpenFullscreen}
          onToggleFullscreen={() => setFullscreen(true)}
          onDownload={handleDownload}
          onDelete={onDelete ? () => void handleDelete() : undefined}
          deleting={deleting}
          deleteError={deleteError}
        />
        {videoTaggingOpen && (
          <MediaViewerVideoTaggingModal
            mediaId={item.id}
            people={people}
            onClose={() => setVideoTaggingOpen(false)}
            onChanged={handleVideoTaggingChanged}
          />
        )}
        <div
          className={`viewer-content__body${detailsOpen && isMobile ? " viewer-content__body--details-open" : ""}`}
        >
          <MediaViewerMedia
            item={item}
            imgRef={imgRef}
            previewUrl={previewUrl}
            motionPairView={motionPairView}
            isRegularStillImage={isRegularStillImage}
            isPixelStillImage={isPixelStillImage}
            imageClassName={viewerImageClassName({
              taggingMode,
              zoomable: canOpenFullscreen,
            })}
            canOpenFullscreen={canOpenFullscreen}
            taggingMode={taggingMode}
            canTagFaces={canTagFaces}
            faces={faces}
            facesLoading={facesLoading}
            facesError={facesError}
            showDetectedFaces={showDetectedFaces}
            imageLayout={imageLayout}
            assigningFace={assigningFace}
            reassigningFace={reassigningFace}
            people={people}
            gesturesEnabled={gesturesEnabled}
            hasPrev={hasPrev}
            hasNext={hasNext}
            goPrev={goPrev}
            goNext={goNext}
            onImageClick={handleImageClick}
            onOpenFullscreen={() => setFullscreen(true)}
            onPixelSwitchToVideo={() => {
              setPixelIsVideo(true);
              setTaggingMode(() => false);
            }}
            onAssigningFaceChange={setAssigningFace}
            onReassigningFaceChange={setReassigningFace}
            onAssignFace={handleAssignFace}
            onReassignFace={handleReassignFace}
            onDismissAutoTagged={handleDismissAutoTagged}
            onConfirmAutoTagged={handleConfirmAutoTagged}
          />
          <MediaViewerDetailsPane
            item={item}
            isMobile={isMobile}
            detailsOpen={detailsOpen}
            onToggleDetails={() => setDetailsOpen((o) => !o)}
            onMetadataUpdated={onUpdate}
          />
        </div>
      </div>
    </ModalPanel>
  );
}
