import { useState } from "react";
import { ActivityDetailModal } from "./activity-detail-modal.js";
import { useActivity } from "./activity-provider";
import { formatElapsed } from "./format-elapsed";

/**
 * Fixed bottom-left summary of server-reported activity (indexing, S3 sync).
 * Click to open a modal with full progress. Visible only while work is in progress.
 */
export function GlobalActivityOverlay() {
  const activity = useActivity();
  const [detailOpen, setDetailOpen] = useState(false);

  if (!activity) return null;

  const indexing = activity.index.inProgress;
  const syncing = activity.sync.inProgress;
  const faceMatching = activity.faceMatch.inProgress;

  if (!indexing && !syncing && !faceMatching && !detailOpen) return null;

  const indexProgress =
    activity.index.progressTotal > 0
      ? `${activity.index.progressProcessed}/${activity.index.progressTotal}`
      : null;
  const indexElapsed = formatElapsed(activity.index.elapsedSeconds);

  const syncLast = activity.sync.lastResult;
  const face = activity.faceMatch;
  const faceProgress =
    face.progressTotal > 0
      ? `${face.progressProcessed}/${face.progressTotal}`
      : null;
  const faceElapsed = formatElapsed(face.elapsedSeconds);

  const busy = indexing || syncing || faceMatching;

  return (
    <>
      {busy && (
        <div
          role="button"
          tabIndex={0}
          className="activity-overlay activity-overlay--interactive"
          aria-label="View background activity details"
          title="Click for full progress"
          onClick={() => setDetailOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setDetailOpen(true);
            }
          }}
        >
          {indexing && (
            <div className="activity-overlay__block">
              <div className="activity-overlay__title">AI indexing</div>
              <div className="activity-overlay__meta">
                {indexProgress && <span>{indexProgress}</span>}
                {indexProgress && indexElapsed && (
                  <span className="activity-overlay__sep" aria-hidden>
                    ·
                  </span>
                )}
                {indexElapsed && <span>{indexElapsed}</span>}
                {!indexProgress && !indexElapsed && <span>Running…</span>}
              </div>
            </div>
          )}
          {faceMatching && (
            <div className="activity-overlay__block">
              <div className="activity-overlay__title">Face matching</div>
              <div className="activity-overlay__meta">
                {faceProgress && <span>{faceProgress}</span>}
                {faceProgress && faceElapsed && (
                  <span className="activity-overlay__sep" aria-hidden>
                    ·
                  </span>
                )}
                {faceElapsed && <span>{faceElapsed}</span>}
                {!faceProgress && !faceElapsed && <span>Running…</span>}
              </div>
            </div>
          )}
          {syncing && (
            <div className="activity-overlay__block">
              <div className="activity-overlay__title">S3 sync</div>
              <div className="activity-overlay__meta">
                {syncLast?.message ? (
                  <span className="activity-overlay__msg">
                    {syncLast.message}
                  </span>
                ) : syncLast && syncLast.total > 0 ? (
                  <span>
                    {syncLast.current}/{syncLast.total}
                  </span>
                ) : (
                  <span>Running…</span>
                )}
              </div>
            </div>
          )}
          <div className="activity-overlay__hint">Click for details</div>
        </div>
      )}
      <ActivityDetailModal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        activity={activity}
      />
    </>
  );
}
