import { useCallback, useEffect, useMemo, useState } from "react";
import { errorMessage, prependApiUrl } from "@/api";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import { FullscreenImage } from "@/features/media/components/media-viewer/fullscreen-image";
import { PixelMpOrImageVideoPreview } from "@/features/media/components/media-viewer/pixel-mp-preview";
import type { FaceBox } from "@/features/media/lib/media-viewer-types";
import {
  ModalBody,
  ModalPanel,
  ModalRoot,
  ModalTitle,
  ModalActions,
} from "@/components/ui/modal";
import type { PersonMediaPreviewItem } from "@lissner/shared";
import {
  deletePerson,
  mergePeople,
  reassignTagToPerson,
  removeTagFromMedia,
  updatePerson,
} from "../api";
import type { Person } from "../lib/people-types";
import { shouldConfirmPersonDelete } from "./person-delete-confirm";
import { PersonSelect, type PersonSelectValue } from "./PersonSelect";
import { FaceMatchReviewItem, isPlaceholderPersonName } from "@lissner/shared";
import { useMatchFaceTags } from "../hooks/use-match-face-tags";
import {
  checkedIdsAfterChange,
  faceBoxFromMedia,
  faceTagImagePath,
  hasFaceBox,
  nextPreviewId,
  toggledFaceSelection,
} from "../lib/match-face-tags";

function pluralize(base: string, count: number): string {
  return count === 1 ? base : `${base}s`;
}

function formatMatchScore(score: number): string {
  const pct = score * 100;
  return pct >= 99.5 ? `${pct.toFixed(1)}%` : `${Math.round(pct)}%`;
}

function deletePersonButtonLabel(faceTagCount: number | undefined): string {
  if (faceTagCount == null) {
    return "Delete person (all face tags)";
  }
  return `Delete person (${faceTagCount} face ${pluralize("tag", faceTagCount)})`;
}

function deletePersonConfirmMessage(
  placeholderName: string,
  count: number | undefined,
): string {
  if (count == null) {
    return `Delete "${placeholderName}"? All face tags for this person will be removed.`;
  }
  return `Delete "${placeholderName}"? This will remove ${count} face ${pluralize("tag", count)}.`;
}

function faceMatchPreviewSrc(
  mediaId: string | null,
  personId: number,
  faceCrop: boolean,
): string | null {
  if (!mediaId) return null;
  if (faceCrop) {
    return prependApiUrl(`/media/${mediaId}/face/${personId}`);
  }
  return prependApiUrl(`/media/${mediaId}/preview`);
}

function faceMatchFullImageSrc(mediaId: string | null): string | null {
  if (!mediaId) return null;
  return prependApiUrl(`/media/${mediaId}/preview`);
}

function MatchFaceStrip({
  faces,
  personId,
  selectedMediaId,
  checkedIds,
  busy,
  onSelect,
  onToggleChecked,
}: {
  faces: PersonMediaPreviewItem[];
  personId: number;
  selectedMediaId: string | null;
  checkedIds: ReadonlySet<string>;
  busy: boolean;
  onSelect: (mediaId: string) => void;
  onToggleChecked: (mediaId: string) => void;
}) {
  if (faces.length < 2) return null;
  return (
    <div className="match-faces-modal__faces" aria-label="All face tags">
      {faces.map((face) => {
        const previewing = face.id === selectedMediaId;
        const checked = checkedIds.has(face.id);
        const previewClass = previewing
          ? "match-faces-modal__face match-faces-modal__face--selected"
          : "match-faces-modal__face";
        return (
          <div key={face.id} className="match-faces-modal__face-item">
            <label className="match-faces-modal__face-check">
              <input
                type="checkbox"
                checked={checked}
                disabled={busy}
                onChange={() => onToggleChecked(face.id)}
                aria-label={checked ? "Deselect face tag" : "Select face tag"}
              />
            </label>
            <button
              type="button"
              className={previewClass}
              aria-pressed={previewing}
              aria-label={
                previewing ? "Selected face tag" : "Show this face tag"
              }
              disabled={busy}
              onClick={() => onSelect(face.id)}
            >
              <img
                src={prependApiUrl(faceTagImagePath(face, personId))}
                alt=""
                className="match-faces-modal__face-img"
              />
            </button>
          </div>
        );
      })}
    </div>
  );
}

function MatchFaceSelectionBar({
  count,
  allSelected,
  people,
  excludeIds,
  busy,
  assignKey,
  onToggleAll,
  onAssign,
  onRemove,
  onCancel,
}: {
  count: number;
  allSelected: boolean;
  people: Person[];
  excludeIds: number[];
  busy: boolean;
  assignKey: number;
  onToggleAll: () => void;
  onAssign: (personId: number) => void;
  onRemove: () => void;
  onCancel: () => void;
}) {
  const handleAssign = (value: PersonSelectValue) => {
    if (typeof value !== "number") return;
    onAssign(value);
  };

  return (
    <div
      className="bulk-actions match-faces-modal__selection"
      aria-label="Selected face tags"
    >
      <span className="bulk-actions__count">{count} selected</span>
      <div className="bulk-actions__buttons">
        <Button
          variant="secondary"
          size="sm"
          disabled={busy}
          onClick={onToggleAll}
        >
          {allSelected ? "Select none" : "Select all"}
        </Button>
        <div className="match-faces-modal__assign">
          <PersonSelect
            key={assignKey}
            people={people}
            excludeIds={excludeIds}
            allowCreate={false}
            placeholder="Assign to…"
            aria-label="Assign selected faces to"
            className="match-faces-modal__select"
            disabled={busy}
            onChange={handleAssign}
          />
        </div>
        <Button
          variant="danger"
          size="sm"
          disabled={busy || count === 0}
          onClick={onRemove}
        >
          Remove tags
        </Button>
        <Button variant="ghost" size="sm" disabled={busy} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

function MatchFaceReviewCard({
  current,
  faces,
  facesLoading,
  facesFailed,
  selectedFace,
  namedPeople,
  busy,
  doneCount,
  totalReview,
  onSelectFace,
  checkedIds,
  allChecked,
  assignKey,
  onToggleChecked,
  onToggleAllChecked,
  onClearChecked,
  onAssignChecked,
  onRemoveChecked,
  onAcceptTop,
  onMergeOther,
  onRename,
  onDiscard,
  onRemoveTagFromPreview,
  onDeletePerson,
  onOpenFullPreview,
}: {
  current: FaceMatchReviewItem;
  faces: PersonMediaPreviewItem[];
  facesLoading: boolean;
  facesFailed: boolean;
  selectedFace: PersonMediaPreviewItem | null;
  namedPeople: Person[];
  busy: boolean;
  doneCount: number;
  totalReview: number;
  onSelectFace: (mediaId: string) => void;
  checkedIds: ReadonlySet<string>;
  allChecked: boolean;
  assignKey: number;
  onToggleChecked: (mediaId: string) => void;
  onToggleAllChecked: () => void;
  onClearChecked: () => void;
  onAssignChecked: (personId: number) => void;
  onRemoveChecked: () => void;
  onAcceptTop: () => void;
  onMergeOther: (targetId: number) => void;
  onRename: (name: string) => void;
  onDiscard: () => void;
  onRemoveTagFromPreview: () => void;
  onDeletePerson: () => void;
  onOpenFullPreview: () => void;
}) {
  const namedOptions = useMemo(
    () => namedPeople.filter((p) => !isPlaceholderPersonName(p.name)),
    [namedPeople],
  );

  const handleMergeOrRename = (value: PersonSelectValue) => {
    if (typeof value === "number") {
      onMergeOther(value);
      return;
    }
    const name = value.createName.trim();
    if (!name) {
      return;
    }
    onRename(name);
  };

  const listedCount = namedPeople.find(
    (x) => x.id === current.placeholderPersonId,
  );
  const faceTagCount =
    faces.length > 0
      ? faces.length
      : (listedCount?.faceTagCount ?? listedCount?.photoCount);

  const previewMediaId = selectedFace?.id ?? current.previewMediaId;
  const previewFaceCrop = selectedFace
    ? hasFaceBox(selectedFace)
    : current.previewFaceCrop;
  const previewSrc = selectedFace
    ? prependApiUrl(faceTagImagePath(selectedFace, current.placeholderPersonId))
    : faceMatchPreviewSrc(
        previewMediaId,
        current.placeholderPersonId,
        previewFaceCrop,
      );

  return (
    <section className="match-faces-modal__section" aria-label="Review">
      <p className="match-faces-modal__progress">
        Review {doneCount + 1} of {totalReview}
      </p>
      <div className="match-faces-modal__card">
        <div className="match-faces-modal__preview-wrap">
          <div
            className={
              previewMediaId
                ? "match-faces-modal__preview match-faces-modal__preview--open-full"
                : "match-faces-modal__preview"
            }
            role={previewMediaId ? "button" : undefined}
            tabIndex={previewMediaId ? 0 : undefined}
            aria-label={
              previewMediaId ? "Open full image in viewer" : undefined
            }
            onClick={() => {
              if (previewMediaId && !busy) onOpenFullPreview();
            }}
            onKeyDown={(e) => {
              if (
                !previewMediaId ||
                busy ||
                (e.key !== "Enter" && e.key !== " ")
              ) {
                return;
              }
              e.preventDefault();
              onOpenFullPreview();
            }}
          >
            {previewMediaId && previewSrc ? (
              previewFaceCrop ? (
                <img
                  src={previewSrc}
                  alt={`${current.placeholderName} face preview`}
                  className="match-faces-modal__preview-img"
                />
              ) : (
                <PixelMpOrImageVideoPreview
                  src={previewSrc}
                  alt={`${current.placeholderName} source media preview`}
                  className="match-faces-modal__preview-img"
                />
              )
            ) : (
              <div className="match-faces-modal__preview-placeholder">
                {facesLoading ? "Loading" : "No preview"}
              </div>
            )}
          </div>
          {previewMediaId && (
            <p className="match-faces-modal__preview-caption">
              {previewFaceCrop
                ? "Tagged face region — click image for full photo"
                : "Click image to enlarge"}
            </p>
          )}
        </div>
        <div className="match-faces-modal__info">
          <h3 className="match-faces-modal__name">{current.placeholderName}</h3>
          {faces.length > 1 && (
            <p className="match-faces-modal__face-count">
              {faces.length} face tags. Check faces that belong to someone else
              and assign them. Check faces that are not a face and remove them.
              Then merge or rename whoever is left.
            </p>
          )}
          {facesFailed && (
            <p className="match-faces-modal__warn">
              Could not load every face tag for this person.
            </p>
          )}
          {!current.hasFaceDescriptors && (
            <p className="match-faces-modal__warn">
              No usable face samples were extracted for this person — merge or
              name with care.
            </p>
          )}
          {current.topMatch ? (
            <p className="match-faces-modal__top">
              Top match: <strong>{current.topMatch.name}</strong>{" "}
              <span className="u-text-muted">
                ({formatMatchScore(current.topMatch.score)})
              </span>
            </p>
          ) : (
            <p className="u-text-muted u-text-sm">
              No strong match to a named person.
            </p>
          )}
        </div>
      </div>

      <MatchFaceStrip
        faces={faces}
        personId={current.placeholderPersonId}
        selectedMediaId={selectedFace?.id ?? null}
        checkedIds={checkedIds}
        busy={busy}
        onSelect={onSelectFace}
        onToggleChecked={onToggleChecked}
      />

      {checkedIds.size > 0 && (
        <MatchFaceSelectionBar
          count={checkedIds.size}
          allSelected={allChecked}
          people={namedOptions}
          excludeIds={[current.placeholderPersonId]}
          busy={busy}
          assignKey={assignKey}
          onToggleAll={onToggleAllChecked}
          onAssign={onAssignChecked}
          onRemove={onRemoveChecked}
          onCancel={onClearChecked}
        />
      )}

      <div className="match-faces-modal__actions-grid">
        <Button
          type="button"
          disabled={busy || !current.topMatch}
          onClick={onAcceptTop}
        >
          Merge into top match
        </Button>
        <div className="match-faces-modal__merge-other">
          <label
            className="match-faces-modal__label"
            htmlFor="match-faces-merge-into"
          >
            Merge into another person — or type a new name to rename
          </label>
          <PersonSelect
            id="match-faces-merge-into"
            className="match-faces-modal__select match-faces-modal__select--full"
            people={namedOptions}
            excludeIds={[current.placeholderPersonId]}
            allowCreate={true}
            formatCreateOption={(name) => `Rename to: ${name}`}
            placeholder="Search people or type a new name…"
            onChange={handleMergeOrRename}
            disabled={busy}
          />
        </div>
        <Button
          type="button"
          variant="ghost"
          disabled={busy}
          onClick={onDiscard}
        >
          Skip for now
        </Button>
        <div
          className="match-faces-modal__bad-match"
          aria-label="Wrong or not a face"
        >
          <p className="match-faces-modal__bad-match-title">
            Wrong tag or not a face?
          </p>
          {previewMediaId ? (
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={onRemoveTagFromPreview}
            >
              {faces.length > 1
                ? "Remove this face tag"
                : "Remove tag from this photo"}
            </Button>
          ) : (
            <p className="match-faces-modal__bad-match-hint u-text-muted u-text-sm">
              No preview image — use delete below if this person should be
              removed entirely.
            </p>
          )}
          <Button
            type="button"
            variant="danger"
            disabled={busy}
            onClick={onDeletePerson}
          >
            {deletePersonButtonLabel(faceTagCount)}
          </Button>
        </div>
      </div>
    </section>
  );
}

export function PeopleMatchFacesWizard({
  initialQueue,
  descriptorsMissingCount = 0,
  namedPeople,
  onClose,
  onMerged,
}: {
  initialQueue: FaceMatchReviewItem[];
  descriptorsMissingCount?: number;
  namedPeople: Person[];
  onClose: () => void;
  onMerged: () => void;
}) {
  const { confirm } = useConfirm();
  const { showToast } = useToast();
  const [queue, setQueue] = useState<FaceMatchReviewItem[]>(initialQueue);
  const [busy, setBusy] = useState(false);
  const [fullPreviewOpen, setFullPreviewOpen] = useState(false);
  const [selectedMediaId, setSelectedMediaId] = useState<string | null>(null);
  const [checkedIds, setCheckedIds] = useState<ReadonlySet<string>>(new Set());
  const [assignKey, setAssignKey] = useState(0);

  const current = queue[0];
  const totalReview = initialQueue.length;
  const doneCount = totalReview - queue.length;
  const { faces, loading, failed, reload } = useMatchFaceTags(
    current?.placeholderPersonId ?? null,
  );
  const selectedFace =
    faces.find((face) => face.id === selectedMediaId) ?? faces[0] ?? null;

  useEffect(() => {
    setQueue(initialQueue);
  }, [initialQueue]);

  useEffect(() => {
    setFullPreviewOpen(false);
    setSelectedMediaId(null);
    setCheckedIds(new Set());
  }, [current?.placeholderPersonId]);

  const popQueue = useCallback(() => {
    setQueue((q) => q.slice(1));
    onMerged();
  }, [onMerged]);

  const handleAcceptTop = useCallback(async () => {
    if (!current?.topMatch) return;
    setBusy(true);
    try {
      await mergePeople(current.placeholderPersonId, current.topMatch.personId);
      popQueue();
    } catch (err) {
      showToast(errorMessage(err, "Merge failed"));
    } finally {
      setBusy(false);
    }
  }, [current, popQueue, showToast]);

  const handleMergeOther = useCallback(
    async (target: number) => {
      if (!current) return;
      const targetName =
        namedPeople.find((person) => person.id === target)?.name ??
        "that person";
      const accepted = await confirm({
        message: `Merge “${current.placeholderName}” into ${targetName}?`,
        title: "Merge people",
        confirmLabel: "Merge",
      });
      if (!accepted) return;
      setBusy(true);
      try {
        await mergePeople(current.placeholderPersonId, target);
        popQueue();
      } catch (err) {
        showToast(errorMessage(err, "Merge failed"));
      } finally {
        setBusy(false);
      }
    },
    [confirm, current, namedPeople, popQueue, showToast],
  );

  const handleRename = useCallback(
    async (name: string) => {
      if (!current) return;
      const trimmed = name.trim();
      if (!trimmed) {
        showToast("Enter a name.", "info");
        return;
      }
      setBusy(true);
      try {
        await updatePerson(current.placeholderPersonId, trimmed);
        popQueue();
      } catch (err) {
        showToast(errorMessage(err, "Rename failed"));
      } finally {
        setBusy(false);
      }
    },
    [current, popQueue, showToast],
  );

  const handleDiscard = useCallback(() => {
    popQueue();
  }, [popQueue]);

  const settleCheckedTags = useCallback(
    async (
      mediaIds: readonly string[],
      run: (mediaId: string) => Promise<void>,
      failureMessage: string,
    ): Promise<void> => {
      if (!current || mediaIds.length === 0) return;
      setBusy(true);
      const results = await Promise.allSettled(mediaIds.map(run));
      const succeeded = mediaIds.filter(
        (_, index) => results[index]?.status === "fulfilled",
      );
      const failedResult = results.find(
        (result) => result.status === "rejected",
      );
      try {
        const remaining = await reload();
        const remainingIds = remaining.map((face) => face.id);
        setCheckedIds(
          (prev) =>
            new Set(checkedIdsAfterChange([...prev], remainingIds, succeeded)),
        );
        if (remaining.length === 0) {
          popQueue();
          return;
        }
        setSelectedMediaId((previewId) => nextPreviewId(remaining, previewId));
        onMerged();
      } catch (err) {
        showToast(
          errorMessage(
            err,
            "Tags changed, but the face list could not be refreshed",
          ),
        );
        onMerged();
      } finally {
        setBusy(false);
      }
      if (failedResult && failedResult.status === "rejected") {
        showToast(errorMessage(failedResult.reason, failureMessage));
      }
    },
    [current, onMerged, popQueue, reload, showToast],
  );

  const handleToggleChecked = useCallback((mediaId: string) => {
    setCheckedIds((prev) => {
      const ids = [...prev];
      const next = ids.includes(mediaId)
        ? ids.filter((id) => id !== mediaId)
        : [...ids, mediaId];
      return new Set(next);
    });
  }, []);

  const handleToggleAllChecked = useCallback(() => {
    setCheckedIds((prev) => {
      const ids = faces.map((face) => face.id);
      const allSelected = ids.length > 0 && ids.every((id) => prev.has(id));
      return new Set(toggledFaceSelection(ids, allSelected));
    });
  }, [faces]);

  const handleClearChecked = useCallback(() => {
    setCheckedIds(new Set());
  }, []);

  const handleAssignChecked = useCallback(
    async (targetId: number) => {
      if (!current) return;
      const mediaIds = [...checkedIds];
      if (mediaIds.length === 0) return;
      const target = namedPeople.find((person) => person.id === targetId);
      if (!target) return;
      setAssignKey((key) => key + 1);
      const accepted = await confirm({
        message: `Move ${mediaIds.length} face ${pluralize("tag", mediaIds.length)} to ${target.name}?`,
        title: "Assign faces",
        confirmLabel: "Move",
      });
      if (!accepted) return;
      const personId = current.placeholderPersonId;
      await settleCheckedTags(
        mediaIds,
        (mediaId) => reassignTagToPerson(mediaId, personId, targetId),
        "Failed to assign some tags",
      );
    },
    [checkedIds, confirm, current, namedPeople, settleCheckedTags],
  );

  const handleRemoveChecked = useCallback(async () => {
    if (!current) return;
    const mediaIds = [...checkedIds];
    if (mediaIds.length === 0) return;
    const accepted = await confirm({
      message: `Remove tag from ${mediaIds.length} photo(s)?`,
      confirmLabel: "Remove",
      variant: "danger",
    });
    if (!accepted) return;
    const personId = current.placeholderPersonId;
    await settleCheckedTags(
      mediaIds,
      (mediaId) => removeTagFromMedia(mediaId, personId),
      "Failed to remove some tags",
    );
  }, [checkedIds, confirm, current, settleCheckedTags]);

  const handleRemoveTagFromPreview = useCallback(async () => {
    const mediaId = selectedFace?.id ?? current?.previewMediaId;
    if (!current || !mediaId) return;
    setBusy(true);
    try {
      await removeTagFromMedia(mediaId, current.placeholderPersonId);
    } catch (err) {
      showToast(errorMessage(err, "Could not remove tag"));
      setBusy(false);
      return;
    }
    try {
      const remaining = await reload();
      onMerged();
      setCheckedIds(
        (prev) =>
          new Set(
            checkedIdsAfterChange(
              [...prev],
              remaining.map((face) => face.id),
              [mediaId],
            ),
          ),
      );
      if (remaining.length === 0) {
        popQueue();
        return;
      }
      setSelectedMediaId((previewId) => nextPreviewId(remaining, previewId));
    } catch (err) {
      showToast(
        errorMessage(
          err,
          "Tag removed, but the face list could not be refreshed",
        ),
      );
      onMerged();
    } finally {
      setBusy(false);
    }
  }, [current, onMerged, popQueue, reload, selectedFace, showToast]);

  const handleDeletePerson = useCallback(async () => {
    if (!current) return;
    const listed = namedPeople.find(
      (x) => x.id === current.placeholderPersonId,
    );
    const count =
      faces.length > 0
        ? faces.length
        : (listed?.faceTagCount ?? listed?.photoCount ?? 0);
    if (shouldConfirmPersonDelete(count)) {
      const confirmMsg = deletePersonConfirmMessage(
        current.placeholderName,
        count,
      );
      const accepted = await confirm({
        message: confirmMsg,
        title: "Delete person",
        confirmLabel: "Delete",
        variant: "danger",
      });
      if (!accepted) return;
    }
    setBusy(true);
    try {
      await deletePerson(current.placeholderPersonId);
      popQueue();
    } catch (err) {
      showToast(errorMessage(err, "Could not delete person"));
    } finally {
      setBusy(false);
    }
  }, [confirm, current, faces.length, namedPeople, popQueue, showToast]);

  useEffect(() => {
    if (!fullPreviewOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullPreviewOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullPreviewOpen]);

  const previewMediaId = selectedFace?.id ?? current?.previewMediaId ?? null;
  const fullPreviewUrl =
    fullPreviewOpen && current ? faceMatchFullImageSrc(previewMediaId) : null;
  const fullPreviewBox: FaceBox | null = selectedFace
    ? faceBoxFromMedia(selectedFace)
    : (current?.previewBox ?? null);

  return (
    <ModalRoot onBackdropClick={busy ? () => {} : onClose}>
      <ModalPanel
        className="match-faces-modal"
        onEscape={busy || fullPreviewOpen ? undefined : onClose}
        trapFocus={!fullPreviewOpen}
      >
        <ModalTitle id="match-faces-title">Match faces</ModalTitle>
        <ModalBody>
          {descriptorsMissingCount > 0 && (
            <p className="u-text-muted u-text-sm u-mb-3">
              {descriptorsMissingCount}{" "}
              {descriptorsMissingCount === 1 ? "person has" : "people have"} no
              stored face descriptors. Run a full library re-index in Admin for
              better merge suggestions.
            </p>
          )}
          {initialQueue.length === 0 ? (
            <p className="u-text-muted u-text-sm">
              No unmatched people to review right now.
            </p>
          ) : !current ? (
            <p className="u-text-muted">All reviewed.</p>
          ) : (
            <MatchFaceReviewCard
              key={current.placeholderPersonId}
              current={current}
              faces={faces}
              facesLoading={loading}
              facesFailed={failed}
              selectedFace={selectedFace}
              namedPeople={namedPeople}
              busy={busy}
              doneCount={doneCount}
              totalReview={totalReview}
              onSelectFace={setSelectedMediaId}
              checkedIds={checkedIds}
              allChecked={
                faces.length > 0 &&
                faces.every((face) => checkedIds.has(face.id))
              }
              assignKey={assignKey}
              onToggleChecked={handleToggleChecked}
              onToggleAllChecked={handleToggleAllChecked}
              onClearChecked={handleClearChecked}
              onAssignChecked={(personId) => void handleAssignChecked(personId)}
              onRemoveChecked={() => void handleRemoveChecked()}
              onAcceptTop={() => void handleAcceptTop()}
              onMergeOther={(id) => void handleMergeOther(id)}
              onRename={(name) => void handleRename(name)}
              onDiscard={handleDiscard}
              onRemoveTagFromPreview={() => void handleRemoveTagFromPreview()}
              onDeletePerson={() => void handleDeletePerson()}
              onOpenFullPreview={() => setFullPreviewOpen(true)}
            />
          )}
        </ModalBody>
        <ModalActions>
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={onClose}
          >
            Close
          </Button>
        </ModalActions>
      </ModalPanel>
      {fullPreviewUrl != null && current != null && (
        <FullscreenImage
          src={fullPreviewUrl}
          alt={`${current.placeholderName} — full image`}
          onClose={() => setFullPreviewOpen(false)}
          faceBox={fullPreviewBox}
        />
      )}
    </ModalRoot>
  );
}
