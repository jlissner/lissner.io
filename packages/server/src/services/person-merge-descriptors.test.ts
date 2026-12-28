import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetMediaTestDb } from "../db/test-media-db.js";
import { execute } from "../db/client.js";
import {
  createNewPerson,
  setImagePeople,
  getStoredFaceDescriptorsForPerson,
} from "../db/media-people.js";
import { collectDescriptorsForPerson } from "./person-merge-suggestions.js";

vi.mock("../faces.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../faces.js")>();
  return {
    ...actual,
    extractFacesFromImage: vi.fn(() => {
      throw new Error(
        "extractFacesFromImage should not run when descriptors are stored",
      );
    }),
  };
});

const insertMinimalMedia = async (id: string): Promise<void> => {
  await execute(
    `INSERT INTO media (id, filename, original_name, mime_type, size, uploaded_at)
     VALUES (?, ?, ?, ?, ?, NOW())`,
    [id, `${id}.jpg`, `${id}.jpg`, "image/jpeg", 1],
  );
};

describe("collectDescriptorsForPerson", () => {
  beforeEach(async () => {
    await resetMediaTestDb();
  });

  it("reads stored descriptors without re-detecting", async () => {
    const pid = await createNewPerson();
    await insertMinimalMedia("m-desc");
    const vector = [0.11, 0.22, 0.33];
    await setImagePeople("m-desc", [
      {
        personId: pid,
        confidence: 0.88,
        box: { x: 0.1, y: 0.1, width: 0.2, height: 0.2 },
        descriptor: vector,
      },
    ]);
    expect(await getStoredFaceDescriptorsForPerson(pid, 5)).toEqual([vector]);
    expect(await collectDescriptorsForPerson(pid)).toEqual([vector]);
  });
});
