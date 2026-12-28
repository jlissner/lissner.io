/**
 * Singleton store for the current placeholder face-match batch job.
 */
import { randomUUID } from "node:crypto";
import type { FaceMatchRunResponse } from "@lissner/shared";
import {
  cloneFaceMatchJobState,
  initialFaceMatchJobState,
  withFaceMatchFail,
  withFaceMatchFinish,
  withFaceMatchProgress,
  withFaceMatchStart,
  type FaceMatchJobState,
} from "./match-job.js";

const store = {
  state: initialFaceMatchJobState() as FaceMatchJobState,
  resultsByJobId: new Map<string, FaceMatchRunResponse>(),
  changeListener: null as (() => void) | null,
};

export function setFaceMatchJobChangeListener(fn: (() => void) | null): void {
  store.changeListener = fn;
}

function emitChanged(): void {
  store.changeListener?.();
}

export function getFaceMatchJobState(): FaceMatchJobState {
  return cloneFaceMatchJobState(store.state);
}

export function startOrJoinFaceMatchJob():
  | { ok: true; jobId: string; started: true }
  | { ok: true; jobId: string; started: false; joined: true } {
  if (store.state.inProgress && store.state.jobId != null) {
    return {
      ok: true,
      jobId: store.state.jobId,
      started: false,
      joined: true,
    };
  }
  const jobId = randomUUID();
  store.resultsByJobId.clear();
  store.state = withFaceMatchStart(
    store.state,
    new Date().toISOString(),
    jobId,
  );
  emitChanged();
  return { ok: true, jobId, started: true };
}

export function setFaceMatchProgress(processed: number, total: number): void {
  store.state = withFaceMatchProgress(store.state, processed, total);
  emitChanged();
}

export function finishFaceMatchJob(
  jobId: string,
  result: FaceMatchRunResponse,
): void {
  const reviewCount = result.reviewQueue.length;
  store.resultsByJobId.set(jobId, result);
  store.state = withFaceMatchFinish(store.state, jobId, reviewCount);
  emitChanged();
}

export function failFaceMatchJob(error: string): void {
  store.state = withFaceMatchFail(store.state, error);
  emitChanged();
}

export function getFaceMatchResult(jobId: string): FaceMatchRunResponse | null {
  return store.resultsByJobId.get(jobId) ?? null;
}
