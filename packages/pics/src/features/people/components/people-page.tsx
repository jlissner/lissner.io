import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { peopleQueryKey } from "../lib/people-query-key";
import { deleteMediaById } from "@/features/media/api";
import { PeopleSidebar } from "./people-sidebar";
import { PeopleDetail } from "./people-detail";
import { PeopleEditModal } from "./people-edit-modal";
import { PeopleMergeModal } from "./people-merge-modal";
import { PeopleAddModal } from "./people-add-modal";
import { PeopleMatchFacesWizard } from "./people-match-faces-wizard";
import { isImage } from "@/features/media/components/media-viewer/media-utils";
import { MediaViewer } from "@/features/media/components/media-viewer";
import { usePeoplePage } from "../hooks/use-people-page";
import { isPlaceholderPersonName } from "@lissner/shared";
import { useFaceMatchBatch } from "../hooks/use-face-match-batch";
import { useIsMobile } from "@/hooks/use-is-mobile";

interface PeoplePageProps {
  onUpdate?: () => void;
  onViewAllPhotos?: (personId: number) => void;
}

export function PeoplePage({ onUpdate, onViewAllPhotos }: PeoplePageProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const [pendingViewerIndex, setPendingViewerIndex] = useState<number | null>(
    null,
  );
  const {
    people,
    loading,
    error,
    peopleSearch,
    setPeopleSearch,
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
    reloadPreview,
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

  const refreshPeoplePage = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: peopleQueryKey });
    void reloadPreview();
    onUpdate?.();
  }, [onUpdate, queryClient, reloadPreview]);

  const onBatchComplete = refreshPeoplePage;

  const {
    busy: matchFacesBusy,
    progressLabel: matchFacesProgressLabel,
    startMatch: runMatchFaces,
    matchFacesOpen,
    setMatchFacesOpen,
    matchFacesQueue,
    descriptorsMissingCount,
  } = useFaceMatchBatch(onBatchComplete);

  const handleDeleteMedia = useCallback(
    async (id: string) => {
      await deleteMediaById(id);
      setPreviewMedia((prev) => prev.filter((m) => m.id !== id));
      setViewingMedia(null);
      refreshPeoplePage();
    },
    [refreshPeoplePage, setPreviewMedia, setViewingMedia],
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
  const hasPlaceholders = people.some((p) => isPlaceholderPersonName(p.name));
  const photoCount =
    selectedPerson?.photoCount ??
    previewMedia.filter((m) => isImage(m.mimeType, m.originalName)).length;
  const viewerTotalCount = previewExhausted
    ? previewMedia.length
    : Math.max(previewMedia.length + 1, photoCount);

  useEffect(() => {
    if (pendingViewerIndex == null) return;
    const entry = previewMedia[pendingViewerIndex];
    if (!entry) return;
    setViewingMedia(entry);
    setPendingViewerIndex(null);
  }, [pendingViewerIndex, previewMedia, setViewingMedia]);

  if (loading) {
    return <div className="u-p-6 u-text-muted u-text-sm">Loading people…</div>;
  }

  if (error) {
    return <div className="u-p-6 u-text-sm">{error}</div>;
  }

  const showList = !isMobile || !selectedId;
  const showDetail = !isMobile || !!selectedId;

  return (
    <div className="people-layout">
      {showList && (
        <PeopleSidebar
          people={people}
          search={peopleSearch}
          onSearchChange={setPeopleSearch}
          selectedId={selectedId}
          menuOpen={menuOpen}
          onSelect={handleSelectPerson}
          onMenuToggle={setMenuOpen}
          onEdit={(p) => {
            setEditModal(p);
            setEditDraft(isPlaceholderPersonName(p.name) ? "" : p.name);
          }}
          onMerge={setMergeModal}
          onDelete={(person) => void handleDeletePerson(person)}
          onAddPerson={() => setAddModalOpen(true)}
          onMatchFaces={hasPlaceholders ? runMatchFaces : undefined}
          matchFacesBusy={matchFacesBusy}
          matchFacesProgressLabel={matchFacesProgressLabel}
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
          totalCount={viewerTotalCount}
          onSelectIndex={(next) => {
            const entry = previewMedia[next];
            if (entry) {
              setViewingMedia(entry);
              return;
            }
            setPendingViewerIndex(next);
            void loadMorePreview();
          }}
          onClose={() => setViewingMedia(null)}
          onUpdate={refreshPeoplePage}
          onDelete={handleDeleteMedia}
        />
      )}
      {matchFacesOpen && (
        <PeopleMatchFacesWizard
          initialQueue={matchFacesQueue}
          descriptorsMissingCount={descriptorsMissingCount}
          namedPeople={people}
          onClose={() => setMatchFacesOpen(false)}
          onMerged={refreshPeoplePage}
        />
      )}
    </div>
  );
}
