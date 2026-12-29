import { describe, expect, it } from "vitest";
import { resolvePersonSelectId } from "./resolve-person-select";

describe("resolvePersonSelectId", () => {
  it("returns an existing person id without creating", async () => {
    const created: string[] = [];
    const id = await resolvePersonSelectId(7, async (name) => {
      created.push(name);
      return { id: 99 };
    });
    expect(id).toBe(7);
    expect(created).toEqual([]);
  });

  it("creates a person when the select value is a new name", async () => {
    const id = await resolvePersonSelectId(
      { createName: "Ada" },
      async (name) => ({ id: name === "Ada" ? 12 : 0 }),
    );
    expect(id).toBe(12);
  });
});
