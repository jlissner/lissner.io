import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { prependApiUrl } from "@/api";
import { formatLocalDateTimeMediumShort } from "@/lib/local-datetime.js";
import { patchMediaDateTaken, putMediaTags } from "../../api";
import { useMediaDetailsQuery } from "../../hooks/use-media-viewer-queries";
import { mediaDetailsQueryKey } from "../../lib/media-viewer-queries";
import { TagAddInput } from "../TagAddInput";
import type { MediaItem } from "./media-utils";
import {
  errorMessageFromPatchResponse,
  isoToDateAndTimeInputs,
  parseDateTakenForm,
  parseMediaPatchResponse,
} from "./media-viewer-date-taken";
import type { MediaDetailsApiResponse } from "@lissner/shared";
type MediaDetails = MediaDetailsApiResponse;

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatLocation(lat: number, lng: number): string {
  const latDir = lat >= 0 ? "N" : "S";
  const lngDir = lng >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(5)}° ${latDir}, ${Math.abs(lng).toFixed(5)}° ${lngDir}`;
}

const EMPTY_TAGS: string[] = [];

interface MediaViewerDetailsProps {
  item: MediaItem;
  onMetadataUpdated?: () => void;
}

export function MediaViewerDetails({
  item,
  onMetadataUpdated,
}: MediaViewerDetailsProps) {
  const queryClient = useQueryClient();
  const detailsQuery = useMediaDetailsQuery(item.id);
  const details = detailsQuery.data ?? null;
  const tags = details?.tags ?? EMPTY_TAGS;
  const [editingDateTaken, setEditingDateTaken] = useState(false);
  const [dateTakenDate, setDateTakenDate] = useState("");
  const [dateTakenTime, setDateTakenTime] = useState("");
  const [dateTakenSaving, setDateTakenSaving] = useState(false);
  const [dateTakenEditError, setDateTakenEditError] = useState<string | null>(
    null,
  );
  const [tagDraft, setTagDraft] = useState("");
  const [tagsSaving, setTagsSaving] = useState(false);
  const [tagsError, setTagsError] = useState<string | null>(null);

  const writeDetails = useCallback(
    (update: (prev: MediaDetails) => MediaDetails) => {
      queryClient.setQueryData<MediaDetails>(
        mediaDetailsQueryKey(item.id),
        (prev) => (prev ? update(prev) : prev),
      );
    },
    [item.id, queryClient],
  );

  const persistTags = useCallback(
    async (nextTags: string[]) => {
      setTagsSaving(true);
      setTagsError(null);
      writeDetails((prev) => ({ ...prev, tags: nextTags }));
      try {
        await putMediaTags(item.id, { tags: nextTags });
        await queryClient.invalidateQueries({ queryKey: ["mediaTags"] });
        await queryClient.invalidateQueries({
          queryKey: mediaDetailsQueryKey(item.id),
        });
        onMetadataUpdated?.();
      } catch (e) {
        setTagsError(e instanceof Error ? e.message : "Could not save tags");
        await queryClient.invalidateQueries({
          queryKey: mediaDetailsQueryKey(item.id),
        });
      } finally {
        setTagsSaving(false);
      }
    },
    [item.id, onMetadataUpdated, queryClient, writeDetails],
  );

  const addDraftTag = useCallback(() => {
    const raw = tagDraft.trim().toLowerCase();
    if (!raw || tagsSaving) return;
    setTagDraft("");
    if (tags.includes(raw)) return;
    const next = [...tags, raw].sort((a, b) => a.localeCompare(b));
    void persistTags(next);
  }, [tagDraft, tagsSaving, tags, persistTags]);

  const removeTag = useCallback(
    (tag: string) => {
      if (tagsSaving) return;
      const next = tags.filter((t) => t !== tag);
      void persistTags(next);
    },
    [tagsSaving, tags, persistTags],
  );

  const beginEditDateTaken = useCallback(() => {
    const { date, time } = isoToDateAndTimeInputs(details?.dateTaken);
    setDateTakenDate(date);
    setDateTakenTime(time);
    setDateTakenEditError(null);
    setEditingDateTaken(true);
  }, [details?.dateTaken]);

  const cancelEditDateTaken = useCallback(() => {
    setEditingDateTaken(false);
    setDateTakenEditError(null);
  }, []);

  const saveDateTaken = useCallback(
    async (evt: React.FormEvent<HTMLFormElement>) => {
      evt.preventDefault();

      const parsed = parseDateTakenForm(dateTakenDate, dateTakenTime);
      if (parsed.kind === "error") {
        setDateTakenEditError(parsed.message);
        return;
      }
      const body =
        parsed.kind === "clear"
          ? ({ dateTaken: null } satisfies { dateTaken: string | null })
          : ({ dateTaken: parsed.at.toISOString() } as const);
      setDateTakenSaving(true);
      setDateTakenEditError(null);
      try {
        const res = await patchMediaDateTaken(item.id, body);
        const rawBody = await res.text();
        if (!res.ok) {
          setDateTakenEditError(
            errorMessageFromPatchResponse(rawBody, res.status),
          );
          return;
        }
        const patch = parseMediaPatchResponse(rawBody);
        if (!patch) {
          setDateTakenEditError(
            "The date may have saved, but the server response was not valid. Refresh the page to confirm.",
          );
          return;
        }
        writeDetails((prev) => ({ ...prev, dateTaken: patch.dateTaken }));
        await queryClient.invalidateQueries({
          queryKey: mediaDetailsQueryKey(item.id),
        });
        setEditingDateTaken(false);
        onMetadataUpdated?.();
      } catch (e) {
        setDateTakenEditError(
          e instanceof Error ? e.message : "Could not save the date",
        );
      } finally {
        setDateTakenSaving(false);
      }
    },
    [
      dateTakenDate,
      dateTakenTime,
      item.id,
      onMetadataUpdated,
      queryClient,
      writeDetails,
    ],
  );

  if (detailsQuery.isLoading) {
    return (
      <div className="viewer-details">
        <h3 className="viewer-details__title">Details</h3>
        <p className="viewer-details__muted">Loading…</p>
      </div>
    );
  }

  if (!details) {
    return (
      <div className="viewer-details">
        <h3 className="viewer-details__title">Details</h3>
        <p className="viewer-details__muted">Could not load details</p>
      </div>
    );
  }

  const hasLocation = details.latitude != null && details.longitude != null;

  return (
    <div className="viewer-details">
      <h3 className="viewer-details__title">Details</h3>
      <dl className="viewer-details__list">
        {details.people && details.people.length > 0 && (
          <>
            <dt className="viewer-details__term">People</dt>
            <dd className="viewer-details__value">
              {details.people.join(", ")}
            </dd>
          </>
        )}
        <dt className="viewer-details__term">Tags</dt>
        <dd className="viewer-details__value">
          <div className="viewer-details__tags">
            {tags.map((t) => (
              <span key={t} className="viewer-details__tag">
                #{t}
                <button
                  type="button"
                  className="viewer-details__tag-remove"
                  onClick={() => removeTag(t)}
                  disabled={tagsSaving}
                  aria-label={`Remove tag ${t}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          <div className="viewer-details__tag-add">
            <TagAddInput
              value={tagDraft}
              onChange={setTagDraft}
              onAdd={addDraftTag}
              excludeTags={tags}
              disabled={tagsSaving}
              saving={tagsSaving}
              suggestionsListId="viewer-tag-suggestions"
            />
          </div>
          {tagsError && (
            <p className="viewer-details__muted u-text-danger">{tagsError}</p>
          )}
          <p className="viewer-details__muted viewer-details__hint">
            Use #tag, @person, AND, OR, NOT in search (example: @someone AND NOT
            @other).
          </p>
        </dd>
        <dt className="viewer-details__term">Uploaded</dt>
        <dd className="viewer-details__value">
          {formatLocalDateTimeMediumShort(details.uploadedAt)}
        </dd>
        <dt className="viewer-details__term">Date taken</dt>
        <dd className="viewer-details__value">
          {editingDateTaken ? (
            <form onSubmit={saveDateTaken}>
              <div className="viewer-details__date-fields">
                <input
                  type="date"
                  className="viewer-details__datetime-input"
                  value={dateTakenDate}
                  onChange={(e) => setDateTakenDate(e.target.value)}
                  disabled={dateTakenSaving}
                  aria-label="Date taken"
                />
                <input
                  type="time"
                  className="viewer-details__datetime-input"
                  value={dateTakenTime}
                  onChange={(e) => setDateTakenTime(e.target.value)}
                  disabled={dateTakenSaving}
                  aria-label="Time taken (optional)"
                />
              </div>
              <p className="viewer-details__muted viewer-details__hint">
                Time is optional; if you leave it blank, 12:00 noon on that day
                is used. Clear the date and save to remove date taken.
              </p>
              {dateTakenEditError && (
                <p className="viewer-details__muted u-text-danger">
                  {dateTakenEditError}
                </p>
              )}
              <div className="viewer-details__actions">
                <button
                  className="btn btn--primary btn--sm"
                  disabled={dateTakenSaving}
                >
                  {dateTakenSaving ? "Saving…" : "Save"}
                </button>
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={cancelEditDateTaken}
                  disabled={dateTakenSaving}
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <>
              {details.dateTaken ? (
                formatLocalDateTimeMediumShort(details.dateTaken)
              ) : (
                <span className="viewer-details__muted">Not set</span>
              )}{" "}
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={beginEditDateTaken}
              >
                {details.dateTaken ? "Edit" : "Set"}
              </button>
            </>
          )}
        </dd>
        <dt className="viewer-details__term">File size</dt>
        <dd className="viewer-details__value">
          {formatFileSize(details.size)}
        </dd>
        <dt className="viewer-details__term">Type</dt>
        <dd className="viewer-details__value">{details.mimeType}</dd>
        <dt className="viewer-details__term">Download</dt>
        <dd className="viewer-details__value">
          <a
            href={prependApiUrl(`/media/${details.id}`)}
            download={details.originalName}
            className="viewer-details__link"
          >
            {details.originalName}
          </a>
          {details.motionCompanion && (
            <>
              <br />
              <a
                href={prependApiUrl(`/media/${details.motionCompanion.id}`)}
                download={details.motionCompanion.originalName}
                className="viewer-details__link"
              >
                {details.motionCompanion.originalName}
              </a>
            </>
          )}
        </dd>
        {details.indexed && (
          <>
            <dt className="viewer-details__term">AI search</dt>
            <dd className="viewer-details__value">
              <span className="viewer-details__badge">Indexed</span>
            </dd>
          </>
        )}
        <dt className="viewer-details__term">Backup</dt>
        <dd className="viewer-details__value">
          {details.backedUp ? (
            <>
              <span className="viewer-details__badge viewer-details__badge--success">
                Backed up
              </span>
              {details.backedUpAt && (
                <span className="viewer-details__sub">
                  {" "}
                  {formatLocalDateTimeMediumShort(details.backedUpAt)}
                </span>
              )}
            </>
          ) : (
            <span className="viewer-details__muted">Not backed up yet</span>
          )}
        </dd>
        {hasLocation && (
          <>
            <dt className="viewer-details__term">Location</dt>
            <dd className="viewer-details__value">
              <a
                href={`https://www.openstreetmap.org/?mlat=${details.latitude}&mlon=${details.longitude}&zoom=15`}
                target="_blank"
                rel="noopener noreferrer"
                className="viewer-details__link"
              >
                {formatLocation(details.latitude!, details.longitude!)}
              </a>
            </dd>
          </>
        )}
      </dl>
    </div>
  );
}
