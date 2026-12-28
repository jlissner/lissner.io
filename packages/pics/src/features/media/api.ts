import { ApiError, apiFetch, apiJson } from "@/api";
import {
  MediaDetailsApiResponse,
  MediaListQueryResponse,
  MediaPatchRequest,
  MediaTagsBulkAddRequest,
  MediaTagsBulkAddResponse,
  MediaTagsListResponse,
  MediaTagsPutRequest,
  TimelineDaysResponse,
} from "@lissner/shared";
import type { GalleryScope } from "./lib/gallery-scope";
import {
  FaceBox,
  TaggedFace,
} from "./components/media-viewer/media-viewer-types";
import type { Person } from "../people/components/people-types";

type ErrorBody = { error?: unknown };

async function toApiError(res: Response, fallback: string): Promise<ApiError> {
  const body = (await res.json().catch((err) => {
    console.error({ err }, "Failed to parse API error JSON (media)");
    return null;
  })) as ErrorBody | null;
  const message = typeof body?.error === "string" ? body.error : fallback;
  return new ApiError(res.status, message, body);
}

export function getMediaDetails(
  mediaId: string,
): Promise<MediaDetailsApiResponse> {
  return apiJson<MediaDetailsApiResponse>(`/media/${mediaId}/details`);
}

/** The server buckets days in this zone so its counts match the days we render. */
function browserTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

function galleryScopeParams(scope: GalleryScope): URLSearchParams {
  const params = new URLSearchParams({ sortBy: scope.sortBy });
  if (scope.mode === "search") {
    params.set("q", scope.q);
  } else if (scope.personId != null) {
    params.set("personId", String(scope.personId));
  }
  return params;
}

export function getGalleryTimelineDays(
  scope: GalleryScope,
): Promise<TimelineDaysResponse> {
  const params = galleryScopeParams(scope);
  params.set("tz", browserTimeZone());
  const path = scope.mode === "search" ? "/search" : "/media";
  return apiJson<TimelineDaysResponse>(`${path}/timeline/days?${params}`);
}

export function getGalleryPage(
  scope: GalleryScope,
  offset: number,
  limit: number,
): Promise<MediaListQueryResponse> {
  const params = galleryScopeParams(scope);
  params.set("offset", String(offset));
  params.set("limit", String(limit));
  const path = scope.mode === "search" ? "/search" : "/media";
  return apiJson<MediaListQueryResponse>(`${path}?${params}`);
}

export function listMediaTags(): Promise<MediaTagsListResponse> {
  return apiJson<MediaTagsListResponse>("/media/tags");
}

export function patchMediaDateTaken(
  mediaId: string,
  body: MediaPatchRequest,
): Promise<Response> {
  return apiFetch(`/media/${mediaId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function putMediaTags(
  mediaId: string,
  body: MediaTagsPutRequest,
): Promise<void> {
  const res = await apiFetch(`/media/${mediaId}/tags`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw await toApiError(res, "Could not save tags");
}

export async function deleteMediaById(id: string): Promise<void> {
  const res = await apiFetch(`/media/${id}`, { method: "DELETE" });
  if (!res.ok) throw await toApiError(res, "Delete failed");
}

export async function postRotateMedia90(
  mediaId: string,
): Promise<{ ok: true; size: number }> {
  const res = await apiFetch(`/media/${mediaId}/rotate`, { method: "POST" });
  if (!res.ok) throw await toApiError(res, "Could not rotate image");
  return (await res.json()) as { ok: true; size: number };
}

export async function runBulkIndex(mediaIds: string[]): Promise<void> {
  await apiJson("/search/index?force=true", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mediaIds }),
  });
}

export async function triggerIndex(
  force = false,
): Promise<{ started?: boolean; error?: string }> {
  const path = force ? "/search/index?force=true" : "/search/index";
  return apiJson<{ started?: boolean; error?: string }>(path, {
    method: "POST",
  });
}

export function listMediaFaces(
  mediaId: string,
  options?: { redetect?: boolean },
): Promise<{
  detected?: FaceBox[];
  tagged?: TaggedFace[];
}> {
  const qs = options?.redetect === true ? "?redetect=true" : "";
  return apiJson<{
    detected?: FaceBox[];
    tagged?: TaggedFace[];
  }>(`/media/${mediaId}/faces${qs}`);
}

export function addPersonToMedia(
  mediaId: string,
  body: { createNew?: true; personId?: number; box?: FaceBox },
): Promise<unknown> {
  return apiJson(`/media/${mediaId}/people`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function removePersonFromMedia(
  mediaId: string,
  personId: number,
): Promise<void> {
  const res = await apiFetch(`/media/${mediaId}/people/${personId}`, {
    method: "DELETE",
  });
  if (!res.ok) throw await toApiError(res, "Failed to remove tag");
}

export async function confirmFaceTag(
  mediaId: string,
  personId: number,
): Promise<void> {
  const res = await apiFetch(`/media/${mediaId}/people/${personId}/confirm`, {
    method: "POST",
  });
  if (!res.ok) throw await toApiError(res, "Failed to confirm tag");
}

export async function reassignPersonInMedia(
  mediaId: string,
  personId: number,
  assignTo: number,
): Promise<void> {
  const res = await apiFetch(`/media/${mediaId}/people/${personId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ assignTo }),
  });
  if (!res.ok) throw await toApiError(res, "Failed to reassign");
}

export function reassignPersonToNewInMedia(
  mediaId: string,
  personId: number,
): Promise<{ newPersonId: number }> {
  return apiJson<{ newPersonId: number }>(
    `/media/${mediaId}/people/${personId}/reassign-new`,
    {
      method: "POST",
    },
  );
}

export function listPeopleForTagging(): Promise<Person[]> {
  return apiJson<Person[]>("/people");
}

export async function bulkPatchDateTaken(
  mediaIds: string[],
  dateTaken: string | null,
): Promise<{ succeeded: number; failed: number }> {
  const acc = { succeeded: 0, failed: 0 };
  for (const id of mediaIds) {
    const res = await apiFetch(`/media/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dateTaken }),
    });
    if (res.ok) acc.succeeded += 1;
    else acc.failed += 1;
  }
  return acc;
}

export function bulkAddMediaTags(
  mediaIds: string[],
  tags: string[],
): Promise<MediaTagsBulkAddResponse> {
  const body: MediaTagsBulkAddRequest = { mediaIds, tags };
  return apiJson<MediaTagsBulkAddResponse>("/media/tags/bulk-add", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function bulkRemoveMediaTags(
  mediaIds: string[],
  tags: string[],
): Promise<MediaTagsBulkAddResponse> {
  const body: MediaTagsBulkAddRequest = { mediaIds, tags };
  return apiJson<MediaTagsBulkAddResponse>("/media/tags/bulk-remove", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
