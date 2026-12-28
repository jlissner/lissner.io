import * as db from "../db/media.js";
import { isEffectiveImageItem } from "../lib/effective-image.js";
import { getFaceSimilarityFn } from "../faces.js";
import type {
  FaceMatchReviewItem,
  FaceMatchRunResponse,
} from "@lissner/shared";
import {
  isPlaceholderPersonName,
  mergeSuggestionsFromDescriptors,
} from "./person-merge-suggestions.js";

async function getFirstImagePreviewForPerson(personId: number): Promise<{
  mediaId: string | null;
  previewFaceCrop: boolean;
  previewBox?: { x: number; y: number; width: number; height: number } | null;
}> {
  const rows = await db.getMediaForPerson(personId, 10);
  const first = rows.find((r) => isEffectiveImageItem(r));
  if (!first) return { mediaId: null, previewFaceCrop: false };
  const hasBox =
    first.x != null &&
    first.y != null &&
    first.width != null &&
    first.height != null &&
    first.width > 0;
  return {
    mediaId: first.id,
    previewFaceCrop: hasBox,
    previewBox: hasBox
      ? { x: first.x!, y: first.y!, width: first.width!, height: first.height! }
      : null,
  };
}

export type FaceMatchBatchOptions = {
  onProgress?: (processed: number, total: number) => void;
};

/**
 * Compare every `Person …` placeholder to every named person and return a review queue.
 * Uses stored `image_people.descriptor` only (no Human re-detect during Match).
 */
export async function runFaceMatchBatch(
  options: FaceMatchBatchOptions = {},
): Promise<FaceMatchRunResponse> {
  if (process.env.BDD_FACE_MATCH_STUB === "1") {
    const names = await db.getPersonNames();
    const ids = await db.getAllPersonIds();
    const ph = ids.find((id) => (names.get(id) ?? "").startsWith("Person"));
    const named = ids.find((id) => !(names.get(id) ?? "").startsWith("Person"));
    if (ph == null || named == null) {
      return { autoMerged: [], reviewQueue: [], descriptorsMissingCount: 0 };
    }
    options.onProgress?.(1, 1);
    return {
      autoMerged: [],
      reviewQueue: [
        {
          placeholderPersonId: ph,
          placeholderName: names.get(ph) ?? `Person ${ph}`,
          hasFaceDescriptors: true,
          topMatch: {
            personId: named,
            name: names.get(named) ?? `Person ${named}`,
            score: 0.99,
          },
          otherMatches: [],
          previewMediaId: null,
          previewFaceCrop: false,
        },
      ],
      descriptorsMissingCount: 0,
    };
  }

  const sim = await getFaceSimilarityFn();
  const names = await db.getPersonNames();
  const allIds = await db.getAllPersonIds();
  const placeholders = allIds.filter((id) => {
    const n = names.get(id) ?? `Person ${id}`;
    return isPlaceholderPersonName(n);
  });
  const namedIds = allIds.filter((id) => {
    const n = names.get(id) ?? `Person ${id}`;
    return !isPlaceholderPersonName(n);
  });

  const descriptorMap = await db.getAllStoredPersonDescriptors();
  const namedDescriptors = new Map(
    namedIds
      .filter((id) => (descriptorMap.get(id) ?? []).length > 0)
      .map((id) => [id, descriptorMap.get(id)!] as const),
  );

  const total = placeholders.length;
  const reviewQueue: FaceMatchReviewItem[] = [];
  let descriptorsMissingCount = 0;

  const sorted = [...placeholders].sort((a, b) => a - b);
  for (const [index, id] of sorted.entries()) {
    const src = descriptorMap.get(id) ?? [];
    const placeholderName = names.get(id) ?? `Person ${id}`;
    const hasFaceDescriptors = src.length > 0;
    if (!hasFaceDescriptors) {
      descriptorsMissingCount++;
    }
    const suggestions = hasFaceDescriptors
      ? mergeSuggestionsFromDescriptors(
          src,
          namedIds,
          names,
          namedDescriptors,
          sim,
        )
      : [];
    const topMatch = suggestions[0] ?? null;
    const otherMatches = suggestions.slice(1);
    const preview = await getFirstImagePreviewForPerson(id);
    reviewQueue.push({
      placeholderPersonId: id,
      placeholderName,
      hasFaceDescriptors,
      topMatch,
      otherMatches,
      previewMediaId: preview.mediaId,
      previewFaceCrop: preview.previewFaceCrop,
      previewBox: preview.previewBox,
    });
    options.onProgress?.(index + 1, total);
  }

  reviewQueue.sort((a, b) => {
    const sa = a.topMatch?.score ?? 0;
    const sb = b.topMatch?.score ?? 0;
    if (sb !== sa) return sb - sa;
    return a.placeholderPersonId - b.placeholderPersonId;
  });

  return { autoMerged: [], reviewQueue, descriptorsMissingCount };
}
