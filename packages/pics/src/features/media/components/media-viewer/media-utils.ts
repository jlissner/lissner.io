import { prependApiUrl } from "@/api";
import { MediaListItem } from "@lissner/shared";

export {
  isImage,
  isPdf,
  isPixelMotionPhotoBasename,
  isText,
  isVideo,
} from "./media-type-checks";

export type MediaItem = MediaListItem;

export function mediaThumbnailUrl(item: { id: string; size: number }): string {
  return prependApiUrl(
    `/media/${item.id}/thumbnail?v=${encodeURIComponent(String(item.size))}`,
  );
}

export function mediaContentUrls(
  id: string,
  previewRev: number,
): { preview: string; full: string } {
  const cacheBust = previewRev > 0 ? `?r=${previewRev}` : "";
  return {
    preview: prependApiUrl(`/media/${id}/preview${cacheBust}`),
    full: prependApiUrl(`/media/${id}${cacheBust}`),
  };
}

export function formatDateLabel(dateKey: string): string {
  if (dateKey === "unknown") return "Unknown date";
  // Interpret YYYY-MM-DD as a local calendar day (noon avoids DST midnight quirks).
  const d = new Date(`${dateKey}T12:00:00`);
  return d.toLocaleDateString(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}
