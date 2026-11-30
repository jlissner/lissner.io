import { TimelineDayCount } from "@lissner/shared";
import {
  galleryVisibleSql,
  galleryVisibleSqlAliased,
  notDeletedSql,
  queryAll,
  queryOne,
} from "./client.js";

type MediaSortBy = "uploaded" | "taken";

type MediaListRow = {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
  backedUpAt?: string | null;
};

type MediaPageRow = MediaListRow & {
  dateTaken?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  motionCompanionId?: string | null;
};

type MediaByIdRow = MediaPageRow & {
  ownerId?: number | null;
  hideFromGallery?: boolean | null;
  deletedAt?: string | null;
};

type MediaFileIssueRow = {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
  issueCode: string;
  issueDetail: string | null;
  issueAt: string | null;
};

export type RecycleBinMediaRow = {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
  deletedAt: string;
  ownerId: number | null;
};

const galleryVisibleM = (): string => galleryVisibleSqlAliased("m");

/** The timestamp the gallery sorts and groups by, for the active sort mode. */
const sortDateExpr = (sortBy: MediaSortBy, prefix = ""): string => {
  const p = prefix ? `${prefix}.` : "";
  return sortBy === "taken"
    ? `COALESCE(${p}date_taken, ${p}uploaded_at)`
    : `${p}uploaded_at`;
};

const getMediaOrderBy = (sortBy: MediaSortBy, prefix = ""): string => {
  const p = prefix ? `${prefix}.` : "";
  return `${sortDateExpr(sortBy, prefix)} DESC, ${p}filename ASC`;
};

const PAGE_COLS = `id, filename, original_name as "originalName", mime_type as "mimeType", size, uploaded_at as "uploadedAt", date_taken as "dateTaken", latitude, longitude, backed_up_at as "backedUpAt",
              motion_companion_id as "motionCompanionId"`;

const PAGE_COLS_M = `m.id, m.filename, m.original_name as "originalName", m.mime_type as "mimeType", m.size, m.uploaded_at as "uploadedAt", m.date_taken as "dateTaken", m.latitude, m.longitude, m.backed_up_at as "backedUpAt",
              m.motion_companion_id as "motionCompanionId"`;

/** No-op: statements are no longer cached. Kept for existing callers. */
/** Case-insensitive lookup by original filename; used for motion pairing and upload checks. */
export const findMediaByOriginalNameCaseInsensitive = (
  originalName: string,
): Promise<{ id: string; originalName: string } | undefined> =>
  queryOne<{ id: string; originalName: string }>(
    `SELECT id, original_name as "originalName" FROM media WHERE LOWER(original_name) = LOWER(?)`,
    [originalName],
  );

/** For duplicate-name checks before upload; matches stored `original_name` case-insensitively. */
export const findExistingMediaByOriginalName = (
  originalName: string,
): Promise<
  { id: string; originalName: string; uploadedAt: string } | undefined
> =>
  queryOne<{ id: string; originalName: string; uploadedAt: string }>(
    `SELECT id, original_name as "originalName", uploaded_at as "uploadedAt" FROM media WHERE LOWER(original_name) = LOWER(?)`,
    [originalName],
  );

export const getAllMediaIds = async (): Promise<Set<string>> => {
  const rows = await queryAll<{ id: string }>(
    `SELECT id FROM media WHERE ${notDeletedSql()}`,
  );
  return new Set(rows.map((r) => r.id));
};

export const listMedia = (): Promise<MediaListRow[]> =>
  queryAll<MediaListRow>(
    `SELECT id, filename, original_name as "originalName", mime_type as "mimeType", size, uploaded_at as "uploadedAt", backed_up_at as "backedUpAt"
       FROM media WHERE ${notDeletedSql()} ORDER BY uploaded_at DESC, filename ASC`,
  );

/** Includes soft-deleted rows — used by backup sync so trash items keep S3 objects. */
export const listMediaIncludingDeleted = (): Promise<MediaListRow[]> =>
  queryAll<MediaListRow>(
    `SELECT id, filename, original_name as "originalName", mime_type as "mimeType", size, uploaded_at as "uploadedAt", backed_up_at as "backedUpAt"
       FROM media ORDER BY uploaded_at DESC, filename ASC`,
  );

export const listMediaWithFileIssues = (): Promise<MediaFileIssueRow[]> =>
  queryAll<MediaFileIssueRow>(
    `SELECT id, original_name as "originalName", mime_type as "mimeType", size, uploaded_at as "uploadedAt",
              file_issue_code as "issueCode", file_issue_detail as "issueDetail", file_issue_at as "issueAt"
       FROM media
       WHERE ${notDeletedSql()}
         AND file_issue_code IS NOT NULL AND TRIM(file_issue_code) != ''
       ORDER BY COALESCE(file_issue_at, uploaded_at) DESC, uploaded_at DESC`,
  );

export const listDeletedMedia = (
  limit: number,
  offset: number,
): Promise<RecycleBinMediaRow[]> =>
  queryAll<RecycleBinMediaRow>(
    `SELECT id, filename, original_name as "originalName", mime_type as "mimeType", size,
            uploaded_at as "uploadedAt", deleted_at as "deletedAt", owner_id as "ownerId"
       FROM media
       WHERE deleted_at IS NOT NULL
       ORDER BY deleted_at DESC, filename ASC
       LIMIT ? OFFSET ?`,
    [limit, offset],
  );

export const getDeletedMediaCount = async (): Promise<number> => {
  const row = await queryOne<{ count: number | string }>(
    `SELECT COUNT(*) as count FROM media WHERE deleted_at IS NOT NULL`,
  );
  return Number(row?.count ?? 0);
};

export const listDeletedMediaIds = async (): Promise<string[]> => {
  const rows = await queryAll<{ id: string }>(
    `SELECT id FROM media WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC, filename ASC`,
  );
  return rows.map((r) => r.id);
};

export const getMediaCount = async (): Promise<number> => {
  const row = await queryOne<{ count: number | string }>(
    `SELECT COUNT(*) as count FROM media WHERE ${galleryVisibleSql()}`,
  );
  return Number(row?.count ?? 0);
};

/** Gallery-visible media IDs (same filter as paginated lists), stable browse order. */
export const listVisibleGalleryMediaIds = async (): Promise<string[]> => {
  const rows = await queryAll<{ id: string }>(
    `SELECT id FROM media WHERE ${galleryVisibleSql()} ORDER BY uploaded_at DESC, filename ASC`,
  );
  return rows.map((r) => r.id);
};

/**
 * DISTINCT so a media row tagged with the same person twice still counts once —
 * otherwise page rows disagree with `getMediaCountForPerson` and the gallery's
 * day counts, which would desync its scroll geometry.
 */
const listPaginatedForPerson = (
  personId: number,
  limit: number,
  offset: number,
  sortBy: MediaSortBy,
): Promise<MediaPageRow[]> =>
  queryAll<MediaPageRow>(
    `SELECT DISTINCT ${PAGE_COLS_M}
       FROM media m
       JOIN image_people ip ON ip.media_id = m.id AND ip.person_id = ?
       WHERE ${galleryVisibleM()}
       ORDER BY ${getMediaOrderBy(sortBy, "m")}
       LIMIT ? OFFSET ?`,
    [personId, limit, offset],
  );

const listPaginatedPlain = (
  limit: number,
  offset: number,
  sortBy: MediaSortBy,
): Promise<MediaPageRow[]> =>
  queryAll<MediaPageRow>(
    `SELECT ${PAGE_COLS}
       FROM media WHERE ${galleryVisibleSql()} ORDER BY ${getMediaOrderBy(sortBy)} LIMIT ? OFFSET ?`,
    [limit, offset],
  );

export const listMediaPaginated = (
  limit: number,
  offset: number,
  personId?: number,
  sortBy: MediaSortBy = "taken",
): Promise<MediaPageRow[]> =>
  personId != null
    ? listPaginatedForPerson(personId, limit, offset, sortBy)
    : listPaginatedPlain(limit, offset, sortBy);

export const getMediaCountForPerson = async (
  personId: number,
): Promise<number> => {
  const row = await queryOne<{ count: number | string }>(
    `SELECT COUNT(DISTINCT ip.media_id) as count FROM image_people ip
       JOIN media m ON m.id = ip.media_id
       WHERE ip.person_id = ? AND ${galleryVisibleM()}`,
    [personId],
  );
  return Number(row?.count ?? 0);
};

export const getMediaById = (id: string): Promise<MediaByIdRow | undefined> =>
  queryOne<MediaByIdRow>(
    `SELECT id, filename, original_name as "originalName", mime_type as "mimeType", size, uploaded_at as "uploadedAt",
        date_taken as "dateTaken", latitude, longitude, owner_id as "ownerId", backed_up_at as "backedUpAt",
        motion_companion_id as "motionCompanionId", hide_from_gallery as "hideFromGallery",
        deleted_at as "deletedAt"
       FROM media WHERE id = ?`,
    [id],
  );

export const getMediaOwnerId = async (
  mediaId: string,
): Promise<number | null> => {
  const row = await queryOne<{ owner_id: number | null }>(
    "SELECT owner_id FROM media WHERE id = ?",
    [mediaId],
  );
  return row?.owner_id ?? null;
};

export const getEmbeddings = (): Promise<
  Array<{ mediaId: string; embedding: string; indexedAt: string }>
> =>
  queryAll<{ mediaId: string; embedding: string; indexedAt: string }>(
    `SELECT media_id as "mediaId", embedding, indexed_at as "indexedAt" FROM embeddings`,
  );

export const getIndexedMediaIds = async (): Promise<Set<string>> => {
  const rows = await queryAll<{ media_id: string }>(
    "SELECT media_id FROM embeddings",
  );
  return new Set(rows.map((r) => r.media_id));
};

export const getMediaByIds = async (
  ids: string[],
): Promise<Array<Omit<MediaByIdRow, "latitude" | "longitude" | "ownerId">>> =>
  ids.length === 0
    ? []
    : queryAll(
        `SELECT id, filename, original_name as "originalName", mime_type as "mimeType", size, uploaded_at as "uploadedAt", date_taken as "dateTaken", backed_up_at as "backedUpAt",
              motion_companion_id as "motionCompanionId", hide_from_gallery as "hideFromGallery",
              deleted_at as "deletedAt"
       FROM media WHERE id IN (${ids.map(() => "?").join(",")})`,
        ids,
      );

export const getAllMediaWithHashes = (): Promise<
  Array<{ id: string; perceptualHash: Buffer }>
> =>
  queryAll<{ id: string; perceptualHash: Buffer }>(
    `SELECT id, perceptual_hash as "perceptualHash" FROM media
       WHERE perceptual_hash IS NOT NULL AND ${notDeletedSql()}`,
  );

export const getMediaPerceptualHash = async (
  mediaId: string,
): Promise<Buffer | null> => {
  const row = await queryOne<{ perceptualHash: Buffer | null }>(
    'SELECT perceptual_hash as "perceptualHash" FROM media WHERE id = ?',
    [mediaId],
  );
  return row?.perceptualHash ?? null;
};

/**
 * Local calendar day in `tz` as text. `AT TIME ZONE` turns the timestamptz into
 * wall-clock time for that zone; TO_CHAR keeps it a string so node-pg does not
 * reinterpret a bare `date` at the server's own midnight.
 */
export const sqlLocalDay = (dateExpr: string): string =>
  `TO_CHAR((${dateExpr} AT TIME ZONE ?)::date, 'YYYY-MM-DD')`;

const dayCountsSql = (sortBy: MediaSortBy, forPerson: boolean): string => {
  const dateExpr = sortDateExpr(sortBy, forPerson ? "m" : "");
  const day = sqlLocalDay(dateExpr);
  return forPerson
    ? `SELECT ${day} as day, COUNT(DISTINCT m.id) as count
       FROM media m JOIN image_people ip ON ip.media_id = m.id
       WHERE ip.person_id = ? AND ${galleryVisibleM()}
       GROUP BY day
       ORDER BY day DESC`
    : `SELECT ${day} as day, COUNT(*) as count
       FROM media WHERE ${galleryVisibleSql()}
       GROUP BY day
       ORDER BY day DESC`;
};

/**
 * One row per calendar day with its item count, newest first — the same order as
 * `listMediaPaginated`, so the running sum of counts gives each day's global offset.
 * Lets the gallery compute exact scroll geometry without loading any items.
 */
export const getDayCounts = async (
  sortBy: MediaSortBy,
  tz: string,
  personId?: number,
): Promise<TimelineDayCount[]> => {
  const rows = await queryAll<{ day: string; count: number | string }>(
    dayCountsSql(sortBy, personId != null),
    personId != null ? [tz, personId] : [tz],
  );
  return rows.map((r) => ({ day: r.day, count: Number(r.count) }));
};
