import { MediaViewerDetails } from "./media-viewer-details";
import type { MediaItem } from "./media-utils";

interface MediaViewerDetailsPaneProps {
  item: MediaItem;
  isMobile: boolean;
  detailsOpen: boolean;
  onToggleDetails: () => void;
  onMetadataUpdated?: () => void;
}

export function MediaViewerDetailsPane({
  item,
  isMobile,
  detailsOpen,
  onToggleDetails,
  onMetadataUpdated,
}: MediaViewerDetailsPaneProps) {
  const showDetails = !isMobile || detailsOpen;

  return (
    <>
      {isMobile && (
        <button
          type="button"
          className="viewer-content__details-toggle"
          data-viewer-gesture-ignore
          onClick={onToggleDetails}
        >
          {detailsOpen ? "Hide details" : "Show details"}
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`viewer-content__details-chevron ${detailsOpen ? "viewer-content__details-chevron--open" : ""}`}
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
      )}
      {showDetails && (
        <aside className="viewer-content__details" data-viewer-gesture-ignore>
          <MediaViewerDetails
            item={item}
            onMetadataUpdated={onMetadataUpdated}
          />
        </aside>
      )}
    </>
  );
}
