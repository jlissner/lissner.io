/** Shared payload for indexing + S3 sync activity (HTTP + WebSocket). */

/** Phases emitted by `runSync` and surfaced on `/api/backup/status` + WebSocket activity. */
type SyncPhase =
  | "listing"
  | "upload-media"
  | "upload-thumbnails"
  | "upload-db"
  | "download-media"
  | "download-thumbnails"
  | "merge-db"
  | "done"
  | "error";

export type SyncProgressMessage = {
  phase: SyncPhase;
  current: number;
  total: number;
  message: string;
  error?: string;
};

export type IndexActivitySlice = {
  inProgress: boolean;
  /** Set while a bulk index job from POST /api/search/index is running. */
  jobId: string | null;
  startedAt: string | null;
  /** Seconds since startedAt when in progress; null otherwise. */
  elapsedSeconds: number | null;
  progressProcessed: number;
  progressTotal: number;
  lastResult: {
    indexed: number;
    skipped: number;
    total: number;
    cancelled?: boolean;
  } | null;
  lastError: string | null;
};

type SyncActivitySlice = {
  inProgress: boolean;
  startedAt: string | null;
  lastResult: SyncProgressMessage | null;
  lastError: string | null;
};

export type FaceMatchActivitySlice = {
  inProgress: boolean;
  /** Set while POST /api/people/match-faces job is running. */
  jobId: string | null;
  startedAt: string | null;
  elapsedSeconds: number | null;
  progressProcessed: number;
  progressTotal: number;
  /** True when review queue is available via GET /people/match-faces/result/:jobId */
  resultReady: boolean;
  /** Set when resultReady — id for GET /people/match-faces/result/:jobId */
  completedJobId: string | null;
  reviewCount: number;
  lastError: string | null;
};

/** Unified activity snapshot (one shape for REST + WebSocket). */
export type ActivitySnapshot = {
  v: 1;
  index: IndexActivitySlice;
  sync: SyncActivitySlice;
  faceMatch: FaceMatchActivitySlice;
};
