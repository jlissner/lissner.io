import { logger } from "../logger.js";
import {
  failFaceMatchJob,
  finishFaceMatchJob,
  setFaceMatchProgress,
  startOrJoinFaceMatchJob,
} from "../faces/match-job-store.js";
import { runFaceMatchBatch } from "./person-face-match.js";

export type StartFaceMatchBatchResult =
  | { ok: true; jobId: string; started: boolean; joined: boolean }
  | { ok: false; reason: "unexpected" };

export function startFaceMatchBatchJob(): StartFaceMatchBatchResult {
  const next = startOrJoinFaceMatchJob();
  if (next.started) {
    void runFaceMatchBatch({
      onProgress: (processed, total) => {
        setFaceMatchProgress(processed, total);
      },
    })
      .then((result) => {
        finishFaceMatchJob(next.jobId, result);
      })
      .catch((err: unknown) => {
        logger.error({ err }, "Face match batch failed");
        failFaceMatchJob(
          err instanceof Error ? err.message : "Face matching failed",
        );
      });
    return {
      ok: true,
      jobId: next.jobId,
      started: true,
      joined: false,
    };
  }
  return {
    ok: true,
    jobId: next.jobId,
    started: false,
    joined: true,
  };
}
