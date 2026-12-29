import type { Person } from "../lib/people-types";

export const personFaceTagCount = (person: Person): number =>
  person.faceTagCount ?? person.photoCount ?? 0;

export const shouldConfirmPersonDelete = (tagCount: number): boolean =>
  tagCount >= 2;

function faceTagLabel(count: number): string {
  return count === 1 ? "face tag" : "face tags";
}

export function personDeleteConfirmMessage(person: Person): string {
  const tagCount = personFaceTagCount(person);
  if (tagCount === 0) {
    return `Delete "${person.name}"?`;
  }
  return `Delete "${person.name}"? This will remove ${tagCount} ${faceTagLabel(tagCount)}.`;
}
