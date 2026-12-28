import { useCallback, useEffect, useState } from "react";
import { errorMessage } from "@/api";
import { useToast } from "@/components/ui/toast";
import {
  addPersonToMedia,
  listMediaFaces,
  listPeopleForTagging,
  reassignPersonInMedia,
  reassignPersonToNewInMedia,
  confirmFaceTag,
  removePersonFromMedia,
} from "../../api";
import type { FaceBox, TaggedFace } from "./media-viewer-types";
import { isVideo } from "./media-utils";

interface UseMediaViewerFacesOptions {
  mediaId: string | undefined;
  taggingMode: boolean;
  mimeType?: string;
  onUpdate?: () => void;
  onTagChange?: () => void;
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

export function useMediaViewerFaces({
  mediaId,
  taggingMode,
  mimeType,
  onUpdate,
  onTagChange,
}: UseMediaViewerFacesOptions) {
  const { showToast } = useToast();
  const [faces, setFaces] = useState<{
    detected: FaceBox[];
    tagged: TaggedFace[];
  } | null>(null);
  const [facesLoading, setFacesLoading] = useState(false);
  const [assigningFace, setAssigningFace] = useState<FaceBox | null>(null);
  const [reassigningFace, setReassigningFace] = useState<TaggedFace | null>(
    null,
  );
  const [people, setPeople] = useState<Array<{ id: number; name: string }>>([]);

  const loadPeople = useCallback(async () => {
    try {
      const peopleData = await listPeopleForTagging();
      setPeople(peopleData);
    } catch {
      setPeople([]);
    }
  }, []);

  const loadFaces = useCallback(async () => {
    if (!mediaId) return;
    setFacesLoading(true);
    try {
      const facesData = await listMediaFaces(mediaId, { redetect: true });
      setFaces({
        detected: facesData.detected ?? [],
        tagged: facesData.tagged ?? [],
      });
    } catch {
      setFaces({ detected: [], tagged: [] });
    } finally {
      setFacesLoading(false);
    }
  }, [mediaId]);

  useEffect(() => {
    if (!mediaId) return;
    void loadPeople();
  }, [mediaId, loadPeople]);

  useEffect(() => {
    if (!mediaId) return;
    if (taggingMode && !isVideo(mimeType ?? "")) void loadFaces();
    else setFaces(null);
  }, [taggingMode, mediaId, mimeType, loadFaces]);

  const handleAssignFace = useCallback(
    async (personId: number | "new") => {
      if (!mediaId || !assigningFace) return;
      try {
        await addPersonToMedia(
          mediaId,
          getAssignFaceBody(personId, assigningFace),
        );
        setAssigningFace(null);
        loadFaces();
        onUpdate?.();
        onTagChange?.();
      } catch (err) {
        showToast(errorMessage(err, "Failed to add tag"));
      }
    },
    [mediaId, assigningFace, loadFaces, onUpdate, onTagChange, showToast],
  );

  const handleReassignFace = useCallback(
    async (action: number | "new" | "remove") => {
      if (!mediaId || !reassigningFace) return;
      if (action === "remove") {
        try {
          await removePersonFromMedia(mediaId, reassigningFace.personId);
          setReassigningFace(null);
          loadFaces();
          onUpdate?.();
          onTagChange?.();
        } catch (err) {
          showToast(errorMessage(err, "Failed to remove tag"));
        }
        return;
      }
      if (action === "new") {
        try {
          await reassignPersonToNewInMedia(mediaId, reassigningFace.personId);
          setReassigningFace(null);
          loadFaces();
          onUpdate?.();
          onTagChange?.();
        } catch (err) {
          showToast(errorMessage(err, "Failed to reassign"));
        }
        return;
      }
      try {
        await reassignPersonInMedia(mediaId, reassigningFace.personId, action);
        setReassigningFace(null);
        loadFaces();
        onUpdate?.();
        onTagChange?.();
      } catch (err) {
        showToast(errorMessage(err, "Failed to reassign"));
      }
    },
    [mediaId, reassigningFace, loadFaces, onUpdate, onTagChange, showToast],
  );

  const handleDismissAutoTagged = useCallback(
    async (personId: number) => {
      if (!mediaId) return;
      try {
        await removePersonFromMedia(mediaId, personId);
        loadFaces();
        onUpdate?.();
        onTagChange?.();
      } catch (err) {
        showToast(errorMessage(err, "Failed to dismiss tag"));
      }
    },
    [mediaId, loadFaces, onUpdate, onTagChange, showToast],
  );

  const handleConfirmAutoTagged = useCallback(
    async (personId: number) => {
      if (!mediaId) return;
      try {
        await confirmFaceTag(mediaId, personId);
        loadFaces();
        onUpdate?.();
        onTagChange?.();
      } catch (err) {
        showToast(errorMessage(err, "Failed to confirm tag"));
      }
    },
    [mediaId, loadFaces, onUpdate, onTagChange, showToast],
  );

  return {
    faces,
    facesLoading,
    assigningFace,
    setAssigningFace,
    reassigningFace,
    setReassigningFace,
    people,
    loadFaces,
    loadPeople,
    handleAssignFace,
    handleReassignFace,
    handleDismissAutoTagged,
    handleConfirmAutoTagged,
  };
}
