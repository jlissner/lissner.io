import { describe, expect, it } from "vitest";
import { initialFaceMatchJobState } from "../faces/match-job.js";
import { initialIndexJobState } from "../indexing/job.js";
import { buildActivitySnapshot } from "./snapshot.js";

describe("buildActivitySnapshot", () => {
  it("includes face match slice", () => {
    const snap = buildActivitySnapshot(
      initialIndexJobState(),
      {
        inProgress: false,
        startedAt: null,
        lastResult: null,
        lastError: null,
      },
      {
        ...initialFaceMatchJobState(),
        inProgress: true,
        jobId: "job-1",
        startedAt: new Date().toISOString(),
        progressProcessed: 1,
        progressTotal: 3,
      },
    );
    expect(snap.faceMatch.inProgress).toBe(true);
    expect(snap.faceMatch.progressTotal).toBe(3);
  });
});
