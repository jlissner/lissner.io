import * as db from "../db/media.js";
import { getFaceSimilarityFn, centroidDescriptor } from "../faces.js";
import { scorePlaceholderAgainstNamed } from "./person-face-match-scoring.js";

/** Auto-generated names like `Person 12` — compare to named people for merge hints. */
export function isPlaceholderPersonName(name: string): boolean {
  return name.trim().startsWith("Person");
}

const MAX_DESCRIPTORS = 12;

export async function collectDescriptorsForPerson(
  personId: number,
): Promise<number[][]> {
  return db.getStoredFaceDescriptorsForPerson(personId, MAX_DESCRIPTORS);
}

export function maxPairwiseSimilarity(
  a: number[][],
  b: number[][],
  sim: (x: number[], y: number[]) => number,
): number {
  return a.reduce(
    (mx, da) =>
      Math.max(
        mx,
        b.reduce((m2, db) => Math.max(m2, sim(da, db)), 0),
      ),
    0,
  );
}

export function personCentroidSimilarity(
  source: number[][],
  target: number[][],
  sim: (a: number[], b: number[]) => number,
): number {
  const aCent = centroidDescriptor(source);
  const bCent = centroidDescriptor(target);
  if (aCent == null || bCent == null) return 0;
  return sim(aCent, bCent);
}

/** Centroid similarity capped by median cross-pair score — avoids fake 100% from duplicate tags. */
export function conservativePersonSimilarity(
  source: number[][],
  target: number[][],
  sim: (a: number[], b: number[]) => number,
): number {
  if (source.length === 0 || target.length === 0) return 0;
  const centroidSim = personCentroidSimilarity(source, target, sim);
  const pairs = source.flatMap((da) => target.map((db) => sim(da, db)));
  const sorted = [...pairs].sort((x, y) => x - y);
  const median = sorted[Math.floor(sorted.length / 2)] ?? 0;
  return Math.min(centroidSim, median);
}

export type MergeSuggestion = { personId: number; name: string; score: number };

/** Compare precomputed stored descriptors (Match + per-person suggestions). */
export function mergeSuggestionsFromDescriptors(
  sourceDescriptors: number[][],
  namedIds: number[],
  names: Map<number, string>,
  namedDescriptors: Map<number, number[][]>,
  sim: (a: number[], b: number[]) => number,
): MergeSuggestion[] {
  return scorePlaceholderAgainstNamed(
    sourceDescriptors,
    namedIds,
    names,
    namedDescriptors,
    sim,
  );
}

/** For a placeholder person, compare stored embeddings to every named person. */
export async function getMergeSuggestionsForPerson(
  sourcePersonId: number,
): Promise<MergeSuggestion[]> {
  const name = await db.getPersonName(sourcePersonId);
  const displayName = name ?? `Person ${sourcePersonId}`;
  if (!isPlaceholderPersonName(displayName)) {
    return [];
  }
  const allIds = await db.getAllPersonIds();
  if (!allIds.includes(sourcePersonId)) {
    return [];
  }

  const sim = await getFaceSimilarityFn();
  const names = await db.getPersonNames();
  const namedIds = allIds.filter((pid) => {
    if (pid === sourcePersonId) return false;
    const n = names.get(pid) ?? `Person ${pid}`;
    return !isPlaceholderPersonName(n);
  });
  const descriptorMap = await db.getAllStoredPersonDescriptors();
  const source = descriptorMap.get(sourcePersonId) ?? [];
  const namedDescriptors = new Map(
    namedIds
      .filter((id) => (descriptorMap.get(id) ?? []).length > 0)
      .map((id) => [id, descriptorMap.get(id)!] as const),
  );
  return mergeSuggestionsFromDescriptors(
    source,
    namedIds,
    names,
    namedDescriptors,
    sim,
  );
}
