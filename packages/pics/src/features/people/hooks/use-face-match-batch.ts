import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, errorMessage } from "@/api";
import { useActivity } from "@/components/activity/activity-provider";
import { useToast } from "@/components/ui/toast";
import type { FaceMatchRunResponse } from "@lissner/shared";
import { fetchMatchFacesResult, startMatchFaces } from "../api";

const SESSION_KEY = "lissner.faceMatch.pendingJobId";

const readPendingJobId = (): string | null => {
  try {
    return sessionStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
};

const writePendingJobId = (jobId: string | null): void => {
  try {
    if (jobId == null) sessionStorage.removeItem(SESSION_KEY);
    else sessionStorage.setItem(SESSION_KEY, jobId);
  } catch {
    /* ignore */
  }
};

export type FaceMatchBatchUi = {
  busy: boolean;
  progressLabel: string | null;
  startMatch: () => Promise<void>;
  matchFacesOpen: boolean;
  setMatchFacesOpen: (open: boolean) => void;
  matchFacesQueue: FaceMatchRunResponse["reviewQueue"];
  descriptorsMissingCount: number;
};

export function useFaceMatchBatch(
  onBatchComplete?: () => void,
): FaceMatchBatchUi {
  const activity = useActivity();
  const { showToast } = useToast();
  const [matchFacesOpen, setMatchFacesOpen] = useState(false);
  const [matchFacesQueue, setMatchFacesQueue] = useState<
    FaceMatchRunResponse["reviewQueue"]
  >([]);
  const [descriptorsMissingCount, setDescriptorsMissingCount] = useState(0);
  const [postPending, setPostPending] = useState(false);
  const fetchedJobRef = useRef<string | null>(null);

  const face = activity?.faceMatch;
  const inProgress = face?.inProgress === true;
  const busy = postPending || inProgress;

  const progressLabel =
    inProgress && face != null && face.progressTotal > 0
      ? `Matching… ${face.progressProcessed}/${face.progressTotal}`
      : inProgress
        ? "Matching…"
        : postPending
          ? "Matching…"
          : null;

  const loadResult = useCallback(
    async (jobId: string) => {
      if (fetchedJobRef.current === jobId) return;
      try {
        const data = await fetchMatchFacesResult(jobId);
        const queue = data.reviewQueue ?? [];
        if (queue.length === 0) {
          const missing = data.descriptorsMissingCount ?? 0;
          showToast(
            missing > 0
              ? "No placeholders to review. Re-index the library so face descriptors are stored."
              : "No unmatched people to compare.",
            "info",
          );
          writePendingJobId(null);
          return;
        }
        fetchedJobRef.current = jobId;
        setMatchFacesQueue(queue);
        setDescriptorsMissingCount(data.descriptorsMissingCount ?? 0);
        setMatchFacesOpen(true);
        writePendingJobId(null);
        onBatchComplete?.();
      } catch (err) {
        if (err instanceof ApiError && err.status === 425) return;
        showToast(errorMessage(err, "Match faces failed"));
        writePendingJobId(null);
      }
    },
    [onBatchComplete, showToast],
  );

  useEffect(() => {
    const fm = activity?.faceMatch;
    if (fm?.inProgress && fm.jobId) {
      writePendingJobId(fm.jobId);
    }
  }, [activity?.faceMatch]);

  useEffect(() => {
    const fm = activity?.faceMatch;
    if (!fm?.resultReady || fm.completedJobId == null) return;
    const pending = readPendingJobId();
    if (pending !== fm.completedJobId) return;
    void loadResult(fm.completedJobId);
  }, [activity?.faceMatch, loadResult]);

  const startMatch = useCallback(async () => {
    setPostPending(true);
    try {
      const { jobId } = await startMatchFaces();
      writePendingJobId(jobId);
      fetchedJobRef.current = null;
    } catch (err) {
      showToast(errorMessage(err, "Match faces failed"));
    } finally {
      setPostPending(false);
    }
  }, [showToast]);

  return {
    busy,
    progressLabel,
    startMatch,
    matchFacesOpen,
    setMatchFacesOpen,
    matchFacesQueue,
    descriptorsMissingCount,
  };
}
