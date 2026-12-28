export interface FaceMatchJobState {
  inProgress: boolean;
  jobId: string | null;
  startedAt: string | null;
  progressProcessed: number;
  progressTotal: number;
  resultReady: boolean;
  reviewCount: number;
  lastError: string | null;
  /** Job ids that finished with a stored result (may outlive inProgress). */
  lastCompletedJobId: string | null;
}

export function initialFaceMatchJobState(): FaceMatchJobState {
  return {
    inProgress: false,
    jobId: null,
    startedAt: null,
    progressProcessed: 0,
    progressTotal: 0,
    resultReady: false,
    reviewCount: 0,
    lastError: null,
    lastCompletedJobId: null,
  };
}

export function cloneFaceMatchJobState(
  state: FaceMatchJobState,
): FaceMatchJobState {
  return { ...state };
}

export function withFaceMatchStart(
  state: FaceMatchJobState,
  startedAt: string,
  jobId: string,
): FaceMatchJobState {
  return {
    ...state,
    inProgress: true,
    jobId,
    startedAt,
    progressProcessed: 0,
    progressTotal: 0,
    resultReady: false,
    reviewCount: 0,
    lastError: null,
    lastCompletedJobId: null,
  };
}

export function withFaceMatchProgress(
  state: FaceMatchJobState,
  processed: number,
  total: number,
): FaceMatchJobState {
  return {
    ...state,
    progressProcessed: processed,
    progressTotal: total,
  };
}

export function withFaceMatchFinish(
  state: FaceMatchJobState,
  jobId: string,
  reviewCount: number,
): FaceMatchJobState {
  return {
    ...state,
    inProgress: false,
    jobId: null,
    resultReady: true,
    reviewCount,
    lastError: null,
    lastCompletedJobId: jobId,
  };
}

export function withFaceMatchFail(
  state: FaceMatchJobState,
  error: string,
): FaceMatchJobState {
  return {
    ...state,
    inProgress: false,
    jobId: null,
    resultReady: false,
    reviewCount: 0,
    lastError: error,
  };
}
