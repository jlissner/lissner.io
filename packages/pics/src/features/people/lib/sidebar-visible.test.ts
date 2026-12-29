import { describe, expect, it } from "vitest";
import { visiblePeopleCount } from "./sidebar-visible";

/** Bug: a deep-linked person past the first sidebar page was missing from the list. */
describe("visiblePeopleCount", () => {
  it("expands the page so the selected person is included", () => {
    expect(visiblePeopleCount(20, 24)).toBe(25);
  });

  it("keeps the current page when the selection is already visible", () => {
    expect(visiblePeopleCount(20, 3)).toBe(20);
    expect(visiblePeopleCount(20, -1)).toBe(20);
  });
});
