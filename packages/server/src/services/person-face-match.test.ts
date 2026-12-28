import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../db/media.js", () => ({
  getPersonNames: vi.fn(),
  getAllPersonIds: vi.fn(),
  getMediaForPerson: vi.fn(),
  getAllStoredPersonDescriptors: vi.fn(),
}));

vi.mock("./person-merge-suggestions.js", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("./person-merge-suggestions.js")>();
  return {
    ...actual,
    mergeSuggestionsFromDescriptors: vi.fn(),
  };
});

vi.mock("../faces.js", () => ({
  getFaceSimilarityFn: vi.fn().mockResolvedValue(() => 0.9),
}));

import * as db from "../db/media.js";
import * as pms from "./person-merge-suggestions.js";
import { runFaceMatchBatch } from "./person-face-match.js";

describe("runFaceMatchBatch", () => {
  beforeEach(() => {
    vi.mocked(db.getPersonNames).mockReset();
    vi.mocked(db.getAllPersonIds).mockReset();
    vi.mocked(db.getMediaForPerson).mockReset();
    vi.mocked(db.getAllStoredPersonDescriptors).mockReset();
    vi.mocked(pms.mergeSuggestionsFromDescriptors).mockReset();
  });

  it("scores each placeholder from stored descriptors without re-detect", async () => {
    vi.mocked(db.getPersonNames).mockResolvedValue(
      new Map([
        [1, "Person 1"],
        [2, "Alice"],
      ]),
    );
    vi.mocked(db.getAllPersonIds).mockResolvedValue([1, 2]);
    vi.mocked(db.getAllStoredPersonDescriptors).mockResolvedValue(
      new Map([
        [1, [[0.1, 0.2]]],
        [2, [[0.3, 0.4]]],
      ]),
    );
    vi.mocked(pms.mergeSuggestionsFromDescriptors).mockReturnValue([
      { personId: 2, name: "Alice", score: 0.999 },
    ]);
    vi.mocked(db.getMediaForPerson).mockResolvedValue([
      {
        id: "m1",
        filename: "a.jpg",
        originalName: "a",
        mimeType: "image/jpeg",
        size: 1,
        uploadedAt: "t",
        dateTaken: null,
        latitude: null,
        longitude: null,
        backedUpAt: null,
        motionCompanionId: null,
        hideFromGallery: null,
        x: 0,
        y: 0,
        width: 10,
        height: 10,
      },
    ]);

    const progress: Array<[number, number]> = [];
    const out = await runFaceMatchBatch({
      onProgress: (p, t) => progress.push([p, t]),
    });
    expect(out.autoMerged).toEqual([]);
    expect(out.reviewQueue).toHaveLength(1);
    expect(out.reviewQueue[0]?.placeholderPersonId).toBe(1);
    expect(out.reviewQueue[0]?.topMatch?.personId).toBe(2);
    expect(out.descriptorsMissingCount).toBe(0);
    expect(progress).toEqual([[1, 1]]);
    expect(db.getAllStoredPersonDescriptors).toHaveBeenCalledTimes(1);
  });

  it("reports descriptorsMissingCount for placeholders without embeddings", async () => {
    vi.mocked(db.getPersonNames).mockResolvedValue(
      new Map([
        [1, "Person 1"],
        [2, "Person 2"],
      ]),
    );
    vi.mocked(db.getAllPersonIds).mockResolvedValue([1, 2]);
    vi.mocked(db.getAllStoredPersonDescriptors).mockResolvedValue(new Map());
    vi.mocked(db.getMediaForPerson).mockResolvedValue([]);

    const out = await runFaceMatchBatch();
    expect(out.reviewQueue).toHaveLength(2);
    expect(out.descriptorsMissingCount).toBe(2);
    expect(pms.mergeSuggestionsFromDescriptors).not.toHaveBeenCalled();
  });
});
