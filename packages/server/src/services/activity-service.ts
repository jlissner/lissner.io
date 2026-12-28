import { buildActivitySnapshot } from "../activity/snapshot.js";
import { getFaceMatchJobState } from "../faces/match-job-store.js";
import { getIndexJobState } from "../indexing/job-store.js";
import { getSyncState } from "../s3/sync-state.js";

/** Unified index + sync + face-match snapshot (HTTP + WebSocket payload shape). */
export function getActivitySnapshot() {
  return buildActivitySnapshot(
    getIndexJobState(),
    getSyncState(),
    getFaceMatchJobState(),
  );
}
