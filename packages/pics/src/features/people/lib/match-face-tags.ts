import type { PersonMediaPreviewItem } from "@lissner/shared";
import type { FaceBox } from "@/features/media/components/media-viewer/media-viewer-types";

const PERSON_FACE_TAG_PAGE = 500;

export function hasFaceBox(item: PersonMediaPreviewItem): boolean {
  return (
    item.x != null &&
    item.y != null &&
    item.width != null &&
    item.height != null &&
    item.width > 0 &&
    item.height > 0
  );
}

export function faceBoxFromMedia(item: PersonMediaPreviewItem): FaceBox | null {
  if (!hasFaceBox(item)) return null;
  return {
    x: item.x ?? 0,
    y: item.y ?? 0,
    width: item.width ?? 0,
    height: item.height ?? 0,
  };
}

export function faceTagImagePath(
  item: PersonMediaPreviewItem,
  personId: number,
): string {
  const version = encodeURIComponent(String(item.size));
  return hasFaceBox(item)
    ? `/media/${item.id}/face/${personId}?v=${version}`
    : `/media/${item.id}/thumbnail?v=${version}`;
}

export function withoutFaceTag(
  faces: readonly PersonMediaPreviewItem[],
  mediaId: string,
): PersonMediaPreviewItem[] {
  return withoutFaceTags(faces, [mediaId]);
}

export function withoutFaceTags(
  faces: readonly PersonMediaPreviewItem[],
  mediaIds: readonly string[],
): PersonMediaPreviewItem[] {
  const dropped = new Set(mediaIds);
  return faces.filter((face) => !dropped.has(face.id));
}

export function nextPreviewId(
  remaining: readonly { id: string }[],
  previewId: string | null,
): string | null {
  if (previewId != null && remaining.some((face) => face.id === previewId)) {
    return previewId;
  }
  return remaining[0]?.id ?? null;
}

export function toggledFaceSelection(
  ids: readonly string[],
  allSelected: boolean,
): string[] {
  if (allSelected) return [];
  return [...ids];
}

export function checkedIdsAfterChange(
  checked: readonly string[],
  remainingIds: readonly string[],
  succeeded: readonly string[],
): string[] {
  if (remainingIds.length < 2) return [];
  const done = new Set(succeeded);
  const stillThere = new Set(remainingIds);
  return checked.filter((id) => !done.has(id) && stillThere.has(id));
}

export async function collectPersonFaceTags(
  personId: number,
  listPage: (
    personId: number,
    options: { limit: number; offset: number },
  ) => Promise<PersonMediaPreviewItem[]>,
): Promise<PersonMediaPreviewItem[]> {
  const loadFrom = async (
    offset: number,
  ): Promise<PersonMediaPreviewItem[]> => {
    const page = await listPage(personId, {
      limit: PERSON_FACE_TAG_PAGE,
      offset,
    });
    if (page.length < PERSON_FACE_TAG_PAGE) return page;
    return [...page, ...(await loadFrom(offset + page.length))];
  };
  return loadFrom(0);
}
