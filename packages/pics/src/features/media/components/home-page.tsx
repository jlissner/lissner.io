import { useCallback, useState } from "react";
import { HomePageHeaderBar } from "./home-page-header-bar";
import { TimelineScrubber } from "./TimelineScrubber";
import { BulkDateModal } from "./BulkDateModal";
import { BulkTagsModal } from "./BulkTagsModal";
import { useHomePage } from "../hooks/use-home-page";
import { VirtualMediaList } from "./virtual-media-list";
import { MediaViewer } from "./media-viewer";

export function HomePage() {
  const [bulkDateOpen, setBulkDateOpen] = useState(false);
  const [bulkTagsOpen, setBulkTagsOpen] = useState(false);

  const {
    scrollContainerRef,
    isSearchMode,
    committedSearchQuery,
    onCommitSearch,
    searching,
    sortBy,
    setSortBy,
    personId,
    setPersonId,
    toolbarError,
    handleIndex,
    indexPolling,
    hasUnindexed,
    selected,
    selectionMode,
    clearSelection,
    handleCheckboxToggle,
    toggleSelectAllForDay,
    handleBulkDownload,
    handleBulkDeleteWrapped,
    handleBulkIndexWrapped,
    bulkAction,
    handleGalleryUpdate,
    handleDelete,
    gallery,
    viewer,
  } = useHomePage();

  const handleBulkDateDone = useCallback(() => {
    setBulkDateOpen(false);
    clearSelection();
    handleGalleryUpdate();
  }, [clearSelection, handleGalleryUpdate]);

  const handleBulkTagsClose = useCallback(() => {
    setBulkTagsOpen(false);
    clearSelection();
  }, [clearSelection]);

  const handleBulkTagsChanged = useCallback(() => {
    handleGalleryUpdate();
  }, [handleGalleryUpdate]);

  const showInitialLoading = gallery.loading && !viewer.item;
  const showEmpty =
    !gallery.loading && gallery.total === 0 && !viewer.item && !gallery.error;

  return (
    <div className="home-page">
      <HomePageHeaderBar
        committedSearchQuery={committedSearchQuery}
        onCommitSearch={onCommitSearch}
        searching={searching}
        onIndex={handleIndex}
        indexPolling={indexPolling}
        toolbarError={toolbarError}
        hasUnindexed={hasUnindexed}
        selectedCount={selected.size}
        onBulkDownload={handleBulkDownload}
        onBulkDelete={handleBulkDeleteWrapped}
        onBulkIndex={handleBulkIndexWrapped}
        onBulkDateTaken={() => setBulkDateOpen(true)}
        onBulkAddTags={() => setBulkTagsOpen(true)}
        onCancelSelection={clearSelection}
        bulkDeleting={bulkAction === "deleting"}
        bulkIndexing={bulkAction === "indexing"}
      />
      {personId != null && (
        <p className="toolbar__status">
          Showing photos for one person.{" "}
          <button type="button" onClick={() => setPersonId(null)}>
            Clear person filter
          </button>
        </p>
      )}
      <div className="home-content">
        <div ref={scrollContainerRef} className="home-content__scroll">
          {showInitialLoading && <p className="empty">Loading…</p>}
          {showEmpty && (
            <p className="empty">
              {isSearchMode
                ? "No matches for this search."
                : "No files yet. Upload some to get started."}
            </p>
          )}
          {gallery.total > 0 && (
            <VirtualMediaList
              rows={gallery.rows}
              virtualRows={gallery.virtualRows}
              totalSize={gallery.virtualizer.getTotalSize()}
              metrics={gallery.metrics}
              getItemAtIndex={gallery.getItemAtIndex}
              selected={selected}
              selectionMode={selectionMode}
              onCheckboxToggle={handleCheckboxToggle}
              onToggleSelectAllForDay={toggleSelectAllForDay}
              onOpenItem={viewer.openAtIndex}
            />
          )}
          {gallery.loadingPages && gallery.total > 0 && (
            <p className="empty">Loading…</p>
          )}
        </div>
        <TimelineScrubber
          sortBy={sortBy}
          setSortBy={setSortBy}
          scrollContainerRef={scrollContainerRef}
          months={gallery.months}
          onJumpToMonth={gallery.jumpToMonth}
        />
      </div>
      <MediaViewer
        item={viewer.item}
        index={viewer.index}
        totalCount={gallery.total}
        onSelectIndex={viewer.onSelectIndex}
        onClose={viewer.dismissViewing}
        onUpdate={handleGalleryUpdate}
        onDelete={handleDelete}
      />
      {bulkDateOpen && selected.size > 0 && (
        <BulkDateModal
          mediaIds={Array.from(selected)}
          onClose={() => setBulkDateOpen(false)}
          onDone={handleBulkDateDone}
          onPartial={handleGalleryUpdate}
        />
      )}
      {bulkTagsOpen && selected.size > 0 && (
        <BulkTagsModal
          mediaIds={Array.from(selected)}
          onClose={handleBulkTagsClose}
          onChanged={handleBulkTagsChanged}
        />
      )}
    </div>
  );
}
