import { describe, expect, it, vi } from "vitest";
import {
  failFaceMatchJob,
  finishFaceMatchJob,
  getFaceMatchJobState,
  getFaceMatchResult,
  setFaceMatchJobChangeListener,
  setFaceMatchProgress,
  startOrJoinFaceMatchJob,
} from "./match-job-store.js";

describe("face match job store", () => {
  it("starts a single job and joins a second start", () => {
    const first = startOrJoinFaceMatchJob();
    expect(first.started).toBe(true);
    expect(getFaceMatchJobState().inProgress).toBe(true);

    const second = startOrJoinFaceMatchJob();
    expect(second.started).toBe(false);
    expect(second.joined).toBe(true);
    expect(second.jobId).toBe(first.jobId);

    failFaceMatchJob("done");
    expect(getFaceMatchJobState().inProgress).toBe(false);
  });

  it("emits progress and stores result", () => {
    const listener = vi.fn();
    setFaceMatchJobChangeListener(listener);
    const { jobId } = startOrJoinFaceMatchJob();
    setFaceMatchProgress(2, 5);
    expect(getFaceMatchJobState().progressProcessed).toBe(2);
    expect(listener).toHaveBeenCalled();

    finishFaceMatchJob(jobId, {
      autoMerged: [],
      reviewQueue: [{ placeholderPersonId: 1 } as never],
    });
    expect(getFaceMatchJobState().resultReady).toBe(true);
    expect(getFaceMatchResult(jobId)?.reviewQueue).toHaveLength(1);
    setFaceMatchJobChangeListener(null);
  });
});
