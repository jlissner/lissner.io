import { conservativePersonSimilarity } from "./person-merge-suggestions.js";

/** Suggestion floor — conservative match; tuned with ADR 0005 fixtures. */
const MIN_SUGGESTION_SIMILARITY = 0.48;
const MAX_SUGGESTION_RESULTS = 12;

export type MergeSuggestion = { personId: number; name: string; score: number };

/** Stored-descriptor similarity: placeholder vs each named person (no re-detect, no per-pair media exclude). */
export function scorePlaceholderAgainstNamed(
  sourceDescriptors: number[][],
  namedIds: number[],
  names: Map<number, string>,
  namedDescriptors: Map<number, number[][]>,
  sim: (a: number[], b: number[]) => number,
): MergeSuggestion[] {
  if (sourceDescriptors.length === 0) {
    return [];
  }
  const out: MergeSuggestion[] = namedIds.reduce<MergeSuggestion[]>(
    (acc, pid) => {
      const candDescriptors = namedDescriptors.get(pid);
      if (candDescriptors == null || candDescriptors.length === 0) {
        return acc;
      }
      const score = conservativePersonSimilarity(
        sourceDescriptors,
        candDescriptors,
        sim,
      );
      if (score < MIN_SUGGESTION_SIMILARITY) {
        return acc;
      }
      return [
        ...acc,
        {
          personId: pid,
          name: names.get(pid) ?? `Person ${pid}`,
          score,
        },
      ];
    },
    [],
  );
  return [...out]
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_SUGGESTION_RESULTS);
}
