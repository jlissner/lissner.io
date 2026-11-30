import { describe, expect, it } from "vitest";
import { buildGalleryRows, rowIndexForMonth } from "./lib/gallery-rows";
import {
  MEDIA_URL_QUERY_KEY,
  parseMediaIdFromSearchString,
} from "./lib/media-viewer-url";

describe("Gherkin: Home media gallery and viewer (features/media/home-gallery.feature)", () => {
  it.todo(
    "Scenario: Media appears in the gallery — see packages/pics/src/features/media/components/home-page.tsx, media-list.tsx",
  );

  it.todo(
    "Scenario: Open a media item from the grid — see packages/pics/src/features/media/components/media-list.tsx, media-viewer/",
  );

  describe("Scenario: Deep link opens the viewer", () => {
    it("parses media id from query when ?media= is present", () => {
      expect(parseMediaIdFromSearchString("?media=item-1")).toBe("item-1");
    });

    it("still reads media when other params are present", () => {
      expect(parseMediaIdFromSearchString("?person=1&media=abc&sort=1")).toBe(
        "abc",
      );
    });
  });

  describe("Scenario: Close the viewer clears the deep link", () => {
    it("after removing the media param, parse returns null while other params can remain", () => {
      const params = new URLSearchParams("person=1&media=to-clear&sort=1");
      params.delete(MEDIA_URL_QUERY_KEY);
      const search = params.toString() === "" ? "" : `?${params.toString()}`;
      expect(parseMediaIdFromSearchString(search)).toBeNull();
      expect(params.has("person")).toBe(true);
    });
  });

  it.todo(
    "Scenario: Rotate a still image — server: packages/packages/server/src/services/media-rotate-service.test.ts; UI: packages/pics/src/features/media/components/media-viewer/media-viewer-content.tsx",
  );

  it.todo(
    "Scenario: Bulk selection for actions — see packages/pics/src/features/media/components/home-page.tsx, media-list.tsx",
  );

  it.todo(
    "Scenario: Bulk download saves each selected file — see packages/pics/src/features/media/lib/download-media-file.test.ts",
  );

  describe("Scenario: Timeline navigation on wide layout", () => {
    it("scroll target row is the month header from the day manifest", () => {
      const rows = buildGalleryRows(
        [
          { day: "2024-03-15", count: 2 },
          { day: "2024-02-01", count: 1 },
        ],
        3,
      );
      const march = rowIndexForMonth(rows, "2024-03");
      const feb = rowIndexForMonth(rows, "2024-02");
      expect(march).toBe(0);
      expect(feb).toBeGreaterThan(0);
      expect(rows[march]?.kind).toBe("header");
      expect(rows[feb]?.kind).toBe("header");
    });
  });
});
