import { useQueryClient } from "@tanstack/react-query";
import { useCallback, type Dispatch, type SetStateAction } from "react";
import { errorMessage } from "@/api";
import { peopleQueryKey } from "../lib/people-query-key";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import {
  createPerson,
  deletePerson,
  deletePersonViaDirectory,
  mergePeople,
  reassignTagToNewPerson,
  reassignTagToPerson,
  removeTagFromMedia,
  updatePerson,
} from "../api";
import type { MergeSuggestion, Person } from "../lib/people-types";
import type { PersonMediaItem } from "./use-people-preview";
import {
  personDeleteConfirmMessage,
  personFaceTagCount,
  shouldConfirmPersonDelete,
} from "../components/person-delete-confirm";

interface UsePeopleMutationsOptions {
  selectedId: number | null;
  isAdmin: boolean;
  onUpdate?: () => void;
  setSelectedId: (id: number | null) => void;
  setPreviewMedia: Dispatch<SetStateAction<PersonMediaItem[]>>;
  setViewingMedia: Dispatch<SetStateAction<PersonMediaItem | null>>;
  setEditModal: Dispatch<SetStateAction<Person | null>>;
  setEditDraft: Dispatch<SetStateAction<string>>;
  setMergeModal: Dispatch<SetStateAction<Person | null>>;
  setMergeTargetId: Dispatch<SetStateAction<string>>;
  setAddModalOpen: Dispatch<SetStateAction<boolean>>;
  setMergeSuggestions: Dispatch<SetStateAction<MergeSuggestion[]>>;
  editModal: Person | null;
  editDraft: string;
}

export function usePeopleMutations({
  selectedId,
  isAdmin,
  onUpdate,
  setSelectedId,
  setPreviewMedia,
  setViewingMedia,
  setEditModal,
  setEditDraft,
  setMergeModal,
  setMergeTargetId,
  setAddModalOpen,
  setMergeSuggestions,
  editModal,
  editDraft,
}: UsePeopleMutationsOptions) {
  const { confirm } = useConfirm();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const refreshPeople = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: peopleQueryKey });
  }, [queryClient]);

  const handleReassign = useCallback(
    async (mediaId: string, assignTo: number | "new") => {
      if (!selectedId) return;
      const isNewPerson = assignTo === "new";
      try {
        const nextSelectedId = isNewPerson
          ? (await reassignTagToNewPerson(mediaId, selectedId)).newPersonId
          : assignTo;
        if (!isNewPerson)
          await reassignTagToPerson(mediaId, selectedId, assignTo);
        setPreviewMedia((prev) => prev.filter((m) => m.id !== mediaId));
        setViewingMedia(null);
        await refreshPeople();
        onUpdate?.();
        setSelectedId(nextSelectedId);
      } catch (err) {
        showToast(errorMessage(err, "Reassign failed"));
      }
    },
    [
      selectedId,
      refreshPeople,
      onUpdate,
      setPreviewMedia,
      setViewingMedia,
      setSelectedId,
      showToast,
    ],
  );

  const handleRemoveFromPhoto = useCallback(
    async (mediaId: string) => {
      if (!selectedId) return;
      try {
        await removeTagFromMedia(mediaId, selectedId);
        setPreviewMedia((prev) => prev.filter((m) => m.id !== mediaId));
        setViewingMedia((prev) => {
          if (prev?.id === mediaId) return null;
          return prev;
        });
        await refreshPeople();
        onUpdate?.();
      } catch (err) {
        showToast(errorMessage(err, "Failed to remove tag"));
      }
    },
    [
      selectedId,
      refreshPeople,
      onUpdate,
      setPreviewMedia,
      setViewingMedia,
      showToast,
    ],
  );

  const handleBulkRemoveFromPhotos = useCallback(
    async (
      mediaIds: string[],
    ): Promise<{ removed: boolean; failedIds: string[] }> => {
      if (!selectedId || mediaIds.length === 0) {
        return { removed: false, failedIds: [] };
      }
      const confirmed = await confirm({
        message: `Remove tag from ${mediaIds.length} photo(s)?`,
        confirmLabel: "Remove",
        variant: "danger",
      });
      if (!confirmed) return { removed: false, failedIds: [] };

      const results = await Promise.allSettled(
        mediaIds.map((mediaId) => removeTagFromMedia(mediaId, selectedId)),
      );
      const removedIds = mediaIds.filter(
        (_, i) => results[i]?.status === "fulfilled",
      );
      const removed = new Set(removedIds);
      const failedIds = mediaIds.filter(
        (_, i) => results[i]?.status === "rejected",
      );
      const failed = failedIds.length > 0;

      if (removed.size > 0) {
        setPreviewMedia((prev) => prev.filter((m) => !removed.has(m.id)));
        setViewingMedia((prev) => (prev && removed.has(prev.id) ? null : prev));
        await refreshPeople();
        onUpdate?.();
      }
      if (failed) {
        showToast(
          errorMessage(
            results.find((r) => r.status === "rejected")?.reason,
            "Failed to remove some tags",
          ),
        );
      }
      return { removed: removed.size > 0, failedIds };
    },
    [
      selectedId,
      refreshPeople,
      onUpdate,
      setPreviewMedia,
      setViewingMedia,
      showToast,
      confirm,
    ],
  );

  const handleMerge = useCallback(
    async (mergeFrom: number, mergeInto: number) => {
      try {
        await mergePeople(mergeFrom, mergeInto);
        setMergeModal(null);
        setMergeTargetId("");
        setSelectedId(mergeInto);
        await refreshPeople();
        onUpdate?.();
      } catch (err) {
        showToast(errorMessage(err, "Merge failed"));
      }
    },
    [
      refreshPeople,
      onUpdate,
      setMergeModal,
      setMergeTargetId,
      setSelectedId,
      showToast,
    ],
  );

  const handleAddPerson = useCallback(
    async (name: string) => {
      try {
        await createPerson(name);
        setAddModalOpen(false);
        await refreshPeople();
        onUpdate?.();
      } catch (err) {
        showToast(errorMessage(err, "Failed to add person"));
        throw err;
      }
    },
    [refreshPeople, onUpdate, setAddModalOpen, showToast],
  );

  const handleDeletePerson = useCallback(
    async (person: Person) => {
      const tagCount = personFaceTagCount(person);
      if (shouldConfirmPersonDelete(tagCount)) {
        const confirmed = await confirm({
          message: personDeleteConfirmMessage(person),
          title: "Delete person",
          confirmLabel: "Delete",
          variant: "danger",
        });
        if (!confirmed) return;
      }
      try {
        if (isAdmin) {
          await deletePersonViaDirectory(person.id);
        } else {
          await deletePerson(person.id);
        }
        if (selectedId === person.id) setSelectedId(null);
        setEditModal((m) => (m?.id === person.id ? null : m));
        setMergeModal((m) => (m?.id === person.id ? null : m));
        await refreshPeople();
        onUpdate?.();
      } catch (err) {
        showToast(errorMessage(err, "Failed to delete"));
      }
    },
    [
      isAdmin,
      selectedId,
      refreshPeople,
      onUpdate,
      setSelectedId,
      setEditModal,
      setMergeModal,
      showToast,
      confirm,
    ],
  );

  const handleSaveName = useCallback(async () => {
    if (!editModal) return;
    const name = editDraft.trim();
    if (!name) return;
    try {
      await updatePerson(editModal.id, name);
      setEditModal(null);
      setEditDraft("");
      await refreshPeople();
      onUpdate?.();
    } catch (err) {
      showToast(errorMessage(err, "Failed to rename"));
    }
  }, [
    editModal,
    editDraft,
    refreshPeople,
    onUpdate,
    setEditModal,
    setEditDraft,
    showToast,
  ]);

  const handleMergeFromSuggestion = useCallback(
    async (mergeIntoId: number) => {
      if (!selectedId) return;
      await handleMerge(selectedId, mergeIntoId);
      setMergeSuggestions([]);
    },
    [selectedId, handleMerge, setMergeSuggestions],
  );

  return {
    handleReassign,
    handleRemoveFromPhoto,
    handleBulkRemoveFromPhotos,
    handleMerge,
    handleSaveName,
    handleAddPerson,
    handleDeletePerson,
    handleMergeFromSuggestion,
  };
}
