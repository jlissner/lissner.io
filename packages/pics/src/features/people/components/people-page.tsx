import { useCallback, useRef, useState } from "react";
import { errorMessage } from "@/api";
import { useToast } from "@/components/ui/toast";
import { deleteMediaById } from "@/features/media/api";
import { PeopleSidebar } from "./people-sidebar";
import { PeopleDetail } from "./people-detail";
import { PeopleEditModal } from "./people-edit-modal";
import { PeopleMergeModal } from "./people-merge-modal";
import { PeopleAddModal } from "./people-add-modal";
import { PeopleMatchFacesWizard } from "./people-match-faces-wizard";
import { isImage } from "@/features/media/components/media-viewer/media-utils";
import { MediaViewer } from "@/features/media/components/media-viewer";
import { usePeoplePage } from "./use-people-page";
import { runMatchFaces as runMatchFacesApi } from "../api";
import { FaceMatchRunResponse } from "@lissner/shared";
import { useIsMobile } from "@/hooks/use-is-mobile";

interface PeoplePageProps {
  onUpdate?: () => void;
  onViewAllPhotos?: (personId: number) => void;
}

export function PeoplePage({ onUpdate, onViewAllPhotos }: PeoplePageProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const { showToast } = useToast();
  const isMobile = useIsMobile();
  const [matchFacesOpen, setMatchFacesOpen] = useState(false);
  const [matchFacesBusy, setMatchFacesBusy] = useState(false);
  const [matchFacesQueue, setMatchFacesQueue] = useState<
    FaceMatchRunResponse["reviewQueue"]
  >([]);

  const {
    people,
    fetchPeople,
    loading,
    selectedId,
    setSelectedId,
    selectedName,
    mergeSuggestions,
    mergeSuggestionsLoading,
    handleMergeFromSuggestion,
    previewMedia,
    previewLoading,
    previewLoadingMore,
    previewExhausted,
    loadMorePreview,
    viewingMedia,
    setViewingMedia,
    setPreviewMedia,
    menuOpen,
    setMenuOpen,
    editModal,
    setEditModal,
    editDraft,
    setEditDraft,
    mergeModal,
    setMergeModal,
    mergeTargetId,
    setMergeTargetId,
    handleMerge,
    handleSaveName,
    handleAddPerson,
    handleDeletePerson,
    handleBulkRemoveFromPhotos,
    addModalOpen,
    setAddModalOpen,
  } = usePeoplePage(onUpdate);

  const runMatchFaces = useCallback(async () => {
    setMatchFacesBusy(true);
    try {
      const data = (await runMatchFacesApi()) as FaceMatchRunResponse;
      setMatchFacesQueue(data.reviewQueue ?? []);
      setMatchFacesOpen(true);
      await fetchPeople({ silent: true });
      onUpdate?.();
    } catch (err) {
      showToast(errorMessage(err, "Match faces failed"));
    } finally {
      setMatchFacesBusy(false);
    }
  }, [fetchPeople, onUpdate, showToast]);

  const handleDeleteMedia = useCallback(
    async (id: string) => {
      await deleteMediaById(id);
      setPreviewMedia((prev) => prev.filter((m) => m.id !== id));
      setViewingMedia(null);
      onUpdate?.();
    },
    [onUpdate, setPreviewMedia, setViewingMedia],
  );

  const handleSelectPerson = useCallback(
    (id: number | null) => {
      setSelectedId(id);
    },
    [setSelectedId],
  );

  const handleBack = useCallback(() => {
    setSelectedId(null);
  }, [setSelectedId]);

  const selectedPerson = people.find((p) => p.id === selectedId);
  const hasPlaceholders = people.some((p) =>
    p.name.trim().startsWith("Person"),
  );
  const photoCount =
    selectedPerson?.photoCount ??
    previewMedia.filter((m) => isImage(m.mimeType, m.originalName)).length;

  if (loading) {
    return <div className="u-p-6 u-text-muted u-text-sm">Loading people…</div>;
  }

  const showList = !isMobile || !selectedId;
  const showDetail = !isMobile || !!selectedId;

  return (
    <div className="people-layout">
      {showList && (
        <PeopleSidebar
          people={people}
          selectedId={selectedId}
          menuOpen={menuOpen}
          onSelect={handleSelectPerson}
          onMenuToggle={setMenuOpen}
          onEdit={(p) => {
            setEditModal(p);
            setEditDraft(p.name.startsWith("Person ") ? "" : p.name);
          }}
          onMerge={setMergeModal}
          onDelete={handleDeletePerson}
          onAddPerson={() => setAddModalOpen(true)}
          onMatchFaces={hasPlaceholders ? runMatchFaces : undefined}
          matchFacesBusy={matchFacesBusy}
          menuRef={menuRef}
        />
      )}
      {showDetail && (
        <PeopleDetail
          selectedId={selectedId}
          selectedName={selectedName || selectedPerson?.name || "Unknown"}
          photoCount={photoCount}
          previewMedia={previewMedia}
          previewLoading={previewLoading}
          previewLoadingMore={previewLoadingMore}
          previewExhausted={previewExhausted}
          mergeSuggestions={mergeSuggestions}
          mergeSuggestionsLoading={mergeSuggestionsLoading}
          onMergeIntoSuggestion={handleMergeFromSuggestion}
          onViewAllPhotos={onViewAllPhotos}
          onPhotoClick={setViewingMedia}
          onBulkRemoveTags={handleBulkRemoveFromPhotos}
          onLoadMorePreview={loadMorePreview}
          onBack={isMobile ? handleBack : undefined}
        />
      )}
      {addModalOpen && (
        <PeopleAddModal
          onAdd={handleAddPerson}
          onClose={() => setAddModalOpen(false)}
        />
      )}
      {editModal && (
        <PeopleEditModal
          person={editModal}
          draft={editDraft}
          onDraftChange={setEditDraft}
          onSave={handleSaveName}
          onClose={() => setEditModal(null)}
        />
      )}
      {mergeModal && (
        <PeopleMergeModal
          person={mergeModal}
          people={people}
          targetId={mergeTargetId}
          onTargetChange={setMergeTargetId}
          onMerge={() => {
            const target = parseInt(mergeTargetId, 10);
            if (!isNaN(target)) handleMerge(mergeModal.id, target);
          }}
          onClose={() => {
            setMergeModal(null);
            setMergeTargetId("");
          }}
        />
      )}
      {viewingMedia && selectedId && (
        <MediaViewer
          item={viewingMedia}
          index={previewMedia.findIndex((m) => m.id === viewingMedia.id)}
          totalCount={previewMedia.length}
          onSelectIndex={(next) => {
            const entry = previewMedia[next];
            if (entry) setViewingMedia(entry);
          }}
          onClose={() => setViewingMedia(null)}
          onUpdate={onUpdate}
          onDelete={handleDeleteMedia}
        />
      )}
      {matchFacesOpen && (
        <PeopleMatchFacesWizard
          initialQueue={matchFacesQueue}
          namedPeople={people}
          onClose={() => setMatchFacesOpen(false)}
          onMerged={() => {
            void fetchPeople({ silent: true });
            onUpdate?.();
          }}
        />
      )}
    </div>
  );
}
