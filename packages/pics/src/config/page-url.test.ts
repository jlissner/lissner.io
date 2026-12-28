import { describe, expect, it } from "vitest";
import { filterSearchForPageNavigation } from "./page-url";

describe("filterSearchForPageNavigation", () => {
  it("clears query when navigating to a different page", () => {
    expect(
      filterSearchForPageNavigation(
        "people",
        "home",
        "?q=beach&sort=uploaded&media=abc",
      ),
    ).toBeUndefined();
    expect(
      filterSearchForPageNavigation("home", "people", "?q=alice&person=42"),
    ).toBeUndefined();
    expect(
      filterSearchForPageNavigation("admin", "home", "?q=x&person=1"),
    ).toBeUndefined();
  });

  it("keeps only params valid for the current page when re-selecting the same page", () => {
    expect(
      filterSearchForPageNavigation(
        "home",
        "home",
        "?q=beach&sort=uploaded&person=3&media=m1",
      ),
    ).toBe("q=beach&sort=uploaded&person=3&media=m1");
    expect(
      filterSearchForPageNavigation(
        "home",
        "home",
        "?q=beach&sort=uploaded&person=3&extra=1",
      ),
    ).toBe("q=beach&sort=uploaded&person=3");
  });

  it("keeps people params only on people", () => {
    expect(
      filterSearchForPageNavigation(
        "people",
        "people",
        "?q=bob&person=99&media=x",
      ),
    ).toBe("q=bob&person=99");
  });
});
