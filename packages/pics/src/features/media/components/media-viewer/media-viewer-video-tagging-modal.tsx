import { useState } from "react";
import { errorMessage } from "@/api";
import { Button } from "@/components/ui/button";
import { ModalPanel } from "@/components/ui/modal";
import {
  PersonSelect,
  type PersonSelectValue,
} from "@/features/people/components/PersonSelect";
import { useCreatePerson } from "@/features/people/hooks/use-create-person";
import { resolvePersonSelectId } from "@/features/people/lib/resolve-person-select";
import { addPersonToMedia, removePersonFromMedia } from "@/features/media/api";
import { useMediaDetailsQuery } from "@/features/media/hooks/use-media-viewer-queries";

interface MediaViewerVideoTaggingModalProps {
  mediaId: string;
  people: Array<{ id: number; name: string }>;
  onClose: () => void;
  onChanged: () => void;
}

function taggedPeopleWithIds(
  taggedPeople: string[],
  people: Array<{ id: number; name: string }>,
): Array<{ name: string; personId: number | null }> {
  return taggedPeople.map((name) => {
    const matches = people.filter((p) => p.name === name);
    if (matches.length === 1) return { name, personId: matches[0].id };
    return { name, personId: null };
  });
}

async function personIdFromSelectValue(
  value: PersonSelectValue,
  createPerson: (name: string) => Promise<{ id: number }>,
  setSaving: (saving: boolean) => void,
): Promise<number> {
  if (typeof value !== "number") setSaving(true);
  return resolvePersonSelectId(value, createPerson);
}

export function MediaViewerVideoTaggingModal({
  mediaId,
  people,
  onClose,
  onChanged,
}: MediaViewerVideoTaggingModalProps) {
  const detailsQuery = useMediaDetailsQuery(mediaId);
  const createPerson = useCreatePerson();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const taggedPeople = detailsQuery.data?.people ?? [];
  const loading = detailsQuery.isLoading || saving;
  const loadError = detailsQuery.isError
    ? "Could not load tagged people"
    : null;
  const shownError = error ?? loadError;
  const tagged = taggedPeopleWithIds(taggedPeople, people);

  const handleRemove = async (personId: number) => {
    setError(null);
    try {
      await removePersonFromMedia(mediaId, personId);
      onChanged();
    } catch (err) {
      setError(errorMessage(err, "Failed to remove tag"));
    }
  };

  const handleAdd = async (value: PersonSelectValue) => {
    setError(null);
    try {
      const personId = await personIdFromSelectValue(
        value,
        createPerson,
        setSaving,
      );
      await addPersonToMedia(mediaId, { personId });
      onChanged();
    } catch (err) {
      setError(errorMessage(err, "Failed to add tag"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.55)",
        zIndex: 2500,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <ModalPanel
        onEscape={onClose}
        aria-label="Tag people"
        style={{
          width: "min(520px, 95vw)",
          background: "var(--color-bg-elevated)",
          border: "1px solid var(--color-border)",
          borderRadius: 12,
          padding: 16,
          boxShadow: "0 10px 30px rgba(0,0,0,0.4)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            marginBottom: 12,
          }}
        >
          <h3 style={{ margin: 0, fontSize: "1rem" }}>Tag people</h3>
          <Button variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>

        <div style={{ display: "grid", gap: 12 }}>
          <div>
            <div
              style={{
                fontSize: "0.875rem",
                color: "var(--color-text-muted)",
                marginBottom: 6,
              }}
            >
              Currently tagged
            </div>
            {loading && <div style={{ fontSize: "0.875rem" }}>Loading…</div>}
            {shownError != null && (
              <div
                role="alert"
                style={{ fontSize: "0.875rem", color: "var(--color-danger)" }}
              >
                {shownError}
              </div>
            )}
            {!loading && tagged.length === 0 && (
              <div style={{ fontSize: "0.875rem" }}>No one tagged yet.</div>
            )}
            {!loading && tagged.length > 0 && (
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                {tagged.map((p) => (
                  <li
                    key={p.name}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 12,
                      padding: "4px 0",
                    }}
                  >
                    <span>{p.name}</span>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={p.personId == null}
                      onClick={() => {
                        if (p.personId == null) return;
                        void handleRemove(p.personId);
                      }}
                    >
                      Remove
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            <div
              style={{
                fontSize: "0.75rem",
                color: "var(--color-text-muted)",
                marginTop: 6,
              }}
            >
              If a name can’t be matched to a unique person, removal is
              disabled.
            </div>
          </div>

          <div>
            <div
              style={{
                fontSize: "0.875rem",
                color: "var(--color-text-muted)",
                marginBottom: 6,
              }}
            >
              Add person
            </div>
            <PersonSelect
              people={people}
              allowCreate={true}
              placeholder="Select…"
              onChange={(value: PersonSelectValue) => void handleAdd(value)}
              disabled={loading}
              style={{ minWidth: 220, maxWidth: "100%" }}
            />
          </div>
        </div>
      </ModalPanel>
    </div>
  );
}
