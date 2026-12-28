import { ActivitySnapshot, SyncProgressMessage } from "@lissner/shared";
import type { FaceMatchJobState } from "../faces/match-job.js";
import type { IndexJobState } from "../indexing/job.js";

function elapsedSince(
  startedAt: string | null,
  active: boolean,
): number | null {
  if (!active || !startedAt) return null;
  return Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000);
}

export function buildActivitySnapshot(
  index: IndexJobState,
  sync: {
    inProgress: boolean;
    startedAt: string | null;
    lastResult: SyncProgressMessage | null;
    lastError: string | null;
  },
  faceMatch: FaceMatchJobState,
): ActivitySnapshot {
  return {
    v: 1,
    index: {
      inProgress: index.inProgress,
      jobId: index.jobId,
      startedAt: index.startedAt,
      elapsedSeconds: elapsedSince(index.startedAt, index.inProgress),
      progressProcessed: index.progressProcessed,
      progressTotal: index.progressTotal,
      lastResult: index.lastResult ? { ...index.lastResult } : null,
      lastError: index.lastError,
    },
    sync: {
      inProgress: sync.inProgress,
      startedAt: sync.startedAt,
      lastResult: sync.lastResult ? { ...sync.lastResult } : null,
      lastError: sync.lastError,
    },
    faceMatch: {
      inProgress: faceMatch.inProgress,
      jobId: faceMatch.jobId,
      startedAt: faceMatch.startedAt,
      elapsedSeconds: elapsedSince(faceMatch.startedAt, faceMatch.inProgress),
      progressProcessed: faceMatch.progressProcessed,
      progressTotal: faceMatch.progressTotal,
      resultReady:
        faceMatch.resultReady && faceMatch.lastCompletedJobId != null,
      completedJobId: faceMatch.lastCompletedJobId,
      reviewCount: faceMatch.reviewCount,
      lastError: faceMatch.lastError,
    },
  };
}
