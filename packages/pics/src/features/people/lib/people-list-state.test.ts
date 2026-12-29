import { describe, expect, it } from "vitest";
import { shouldClearMissingPerson } from "./people-list-state";

describe("shouldClearMissingPerson", () => {
  it("keeps the URL person when the list failed to load", () => {
    expect(
      shouldClearMissingPerson({
        loading: false,
        loadFailed: true,
        selectedId: 42,
        people: [],
      }),
    ).toBe(false);
  });

  it("clears a person that is absent after a successful load", () => {
    expect(
      shouldClearMissingPerson({
        loading: false,
        loadFailed: false,
        selectedId: 42,
        people: [{ id: 1 }],
      }),
    ).toBe(true);
  });
});
