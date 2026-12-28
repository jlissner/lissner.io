interface MediaViewerNavProps {
  hasPrev: boolean;
  hasNext: boolean;
  goPrev: () => void;
  goNext: () => void;
}

function NavChevron({ direction }: { direction: "prev" | "next" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={direction === "prev" ? "M15 18l-6-6 6-6" : "M9 18l6-6-6-6"} />
    </svg>
  );
}

export function MediaViewerNav({
  hasPrev,
  hasNext,
  goPrev,
  goNext,
}: MediaViewerNavProps) {
  return (
    <>
      {hasPrev && (
        <button
          type="button"
          className="viewer-nav viewer-nav--prev"
          onClick={goPrev}
          aria-label="Previous"
        >
          <NavChevron direction="prev" />
        </button>
      )}
      {hasNext && (
        <button
          type="button"
          className="viewer-nav viewer-nav--next"
          onClick={goNext}
          aria-label="Next"
        >
          <NavChevron direction="next" />
        </button>
      )}
    </>
  );
}
