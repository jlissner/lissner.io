import type { FaceBox, TaggedFace } from "./media-viewer-types";

export const mediaDetailsQueryKey = (
  mediaId: string,
): readonly ["media", "details", string] => ["media", "details", mediaId];

export const mediaFacesQueryKey = (
  mediaId: string,
): readonly ["media", "faces", string] => ["media", "faces", mediaId];

export const mediaContentQueryKey = (
  mediaId: string,
): readonly ["media", "content", string] => ["media", "content", mediaId];

export function facesFromResponse(data: {
  detected?: FaceBox[];
  tagged?: TaggedFace[];
}): { detected: FaceBox[]; tagged: TaggedFace[] } {
  return {
    detected: data.detected ?? [],
    tagged: data.tagged ?? [],
  };
}
