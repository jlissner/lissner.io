import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ImagePersonEntry } from "../faces.js";
import { remapClusterPersonIdsToNewDbPeople } from "./media.js";

vi.mock("../db/media.js", () => ({
  createNewPerson: vi.fn(),
}));

import * as db from "../db/media.js";

describe("remapClusterPersonIdsToNewDbPeople", () => {
  beforeEach(() => {
    vi.mocked(db.createNewPerson).mockReset();
    vi.mocked(db.createNewPerson)
      .mockResolvedValueOnce(501)
      .mockResolvedValueOnce(502);
  });

  it("never uses local cluster ids as database person_ids", async () => {
    const entries: ImagePersonEntry[] = [
      {
        personId: 1,
        confidence: 0.9,
        box: { x: 0, y: 0, width: 0.1, height: 0.1 },
        descriptor: [0.1, 0.2],
      },
    ];
    const map = new Map<string, ImagePersonEntry[]>([["media-a", entries]]);
    const out = await remapClusterPersonIdsToNewDbPeople(map);
    const remapped = out.get("media-a") ?? [];
    expect(remapped[0]?.personId).toBe(501);
    expect(remapped[0]?.personId).not.toBe(1);
  });
});
