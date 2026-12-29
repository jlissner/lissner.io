import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { errorMessage } from "@/api";
import { useToast } from "@/components/ui/toast";
import { peopleQueryKey } from "@/features/people/lib/people-query-key";
import {
  addPersonToMedia,
  confirmFaceTag,
  reassignPersonInMedia,
  reassignPersonToNewInMedia,
  removePersonFromMedia,
} from "../../api";
import {
  useInvalidateMediaViewerItem,
  useMediaFacesQuery,
  useTaggingPeopleQuery,
} from "../../hooks/use-media-viewer-queries";
import type { FaceBox, TaggedFace } from "../../lib/media-viewer-types";
import { isVideo } from "./media-utils";

interface UseMediaViewerFacesOptions {
  mediaId: string | undefined;
  taggingMode: boolean;
  mimeType?: string;
  onUpdate?: () => void;
}

function visibleFaces(
  enabled: boolean,
  data: { detected: FaceBox[]; tagged: TaggedFace[] } | undefined,
): { detected: FaceBox[]; tagged: TaggedFace[] } | null {
  if (!enabled) return null;
  return data ?? null;
}

function getAssignFaceBody(
  personId: number | "new",
  assigningFace: FaceBox,
): {
  createNew?: true;
  personId?: number;
  box: FaceBox;
} {
  if (personId === "new") {
    return { createNew: true, box: assigningFace };
  }
  return { personId, box: assigningFace };
}

function reassignFaceRequest(
  mediaId: string,
  personId: number,
  action: number | "new" | "remove",
): { run: () => Promise<unknown>; error: string } {
  if (action === "remove") {
    return {
      run: () => removePersonFromMedia(mediaId, personId),
      error: "Failed to remove tag",
    };
  }
  if (action === "new") {
    return {
      run: () => reassignPersonToNewInMedia(mediaId, personId),
      error: "Failed to reassign",
    };
  }
  return {
    run: () => reassignPersonInMedia(mediaId, personId, action),
    error: "Failed to reassign",
  };
}

export function useMediaViewerFaces({
  mediaId,
  taggingMode,
  mimeType,
  onUpdate,
}: UseMediaViewerFacesOptions) {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const invalidateItem = useInvalidateMediaViewerItem();
  const [assigningFace, setAssigningFace] = useState<FaceBox | null>(null);
  const [reassigningFace, setReassigningFace] = useState<TaggedFace | null>(
    null,
  );

  const facesEnabled =
    mediaId != null && taggingMode && !isVideo(mimeType ?? "");
  const facesQuery = useMediaFacesQuery(mediaId ?? "", facesEnabled);
  const peopleQuery = useTaggingPeopleQuery(mediaId != null);

  const faces = visibleFaces(facesEnabled, facesQuery.data);
  const facesLoading = facesEnabled && facesQuery.isLoading;
  const facesError =
    facesEnabled && facesQuery.isError && facesQuery.data == null
      ? "Could not load faces"
      : null;
  const people = peopleQuery.data ?? [];

  const refreshAfterTagChange = useCallback(async () => {
    if (!mediaId) return;
    await invalidateItem(mediaId);
    onUpdate?.();
  }, [invalidateItem, mediaId, onUpdate]);

  const handleAssignFace = useCallback(
    async (personId: number | "new") => {
      if (!mediaId || !assigningFace) return;
      try {
        await addPersonToMedia(
          mediaId,
          getAssignFaceBody(personId, assigningFace),
        );
        if (personId === "new") {
          await queryClient.invalidateQueries({ queryKey: peopleQueryKey });
        }
        setAssigningFace(null);
        await refreshAfterTagChange();
      } catch (err) {
        showToast(errorMessage(err, "Failed to add tag"));
      }
    },
    [mediaId, assigningFace, queryClient, refreshAfterTagChange, showToast],
  );

  const handleReassignFace = useCallback(
    async (action: number | "new" | "remove") => {
      if (!mediaId || !reassigningFace) return;
      const request = reassignFaceRequest(
        mediaId,
        reassigningFace.personId,
        action,
      );
      try {
        await request.run();
        if (action === "new") {
          await queryClient.invalidateQueries({ queryKey: peopleQueryKey });
        }
        setReassigningFace(null);
        await refreshAfterTagChange();
      } catch (err) {
        showToast(errorMessage(err, request.error));
      }
    },
    [mediaId, queryClient, reassigningFace, refreshAfterTagChange, showToast],
  );

  const handleDismissAutoTagged = useCallback(
    async (personId: number) => {
      if (!mediaId) return;
      try {
        await removePersonFromMedia(mediaId, personId);
        await refreshAfterTagChange();
      } catch (err) {
        showToast(errorMessage(err, "Failed to dismiss tag"));
      }
    },
    [mediaId, refreshAfterTagChange, showToast],
  );

  const handleConfirmAutoTagged = useCallback(
    async (personId: number) => {
      if (!mediaId) return;
      try {
        await confirmFaceTag(mediaId, personId);
        await refreshAfterTagChange();
      } catch (err) {
        showToast(errorMessage(err, "Failed to confirm tag"));
      }
    },
    [mediaId, refreshAfterTagChange, showToast],
  );

  return {
    faces,
    facesLoading,
    facesError,
    assigningFace,
    setAssigningFace,
    reassigningFace,
    setReassigningFace,
    people,
    handleAssignFace,
    handleReassignFace,
    handleDismissAutoTagged,
    handleConfirmAutoTagged,
  };
}
