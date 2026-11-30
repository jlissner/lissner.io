import { describe, expect, it } from "vitest";
import {
  searchIndexBodySchema,
  searchListQuerySchema,
  searchTimelineDaysQuerySchema,
} from "./search-schemas.js";

describe("searchListQuerySchema", () => {
  it("requires q", () => {
    expect(() => searchListQuerySchema.parse({})).toThrow();
  });

  it("parses q with default pagination", () => {
    expect(searchListQuerySchema.parse({ q: "cats" })).toEqual({
      q: "cats",
      limit: 50,
      offset: 0,
      sortBy: "taken",
    });
  });

  it("parses limit and offset", () => {
    expect(
      searchListQuerySchema.parse({ q: "cats", limit: "10", offset: "50" }),
    ).toEqual({
      q: "cats",
      limit: 10,
      offset: 50,
      sortBy: "taken",
    });
  });
});

describe("searchTimelineDaysQuerySchema", () => {
  it("parses q with default sortBy and tz", () => {
    expect(searchTimelineDaysQuerySchema.parse({ q: "beach" })).toEqual({
      q: "beach",
      sortBy: "taken",
      tz: "UTC",
    });
  });

  it("accepts an IANA zone", () => {
    expect(
      searchTimelineDaysQuerySchema.parse({
        q: "beach",
        tz: "America/Chicago",
      }).tz,
    ).toBe("America/Chicago");
  });

  it("rejects an unknown zone so it fails as a 400, not a Postgres error", () => {
    expect(() =>
      searchTimelineDaysQuerySchema.parse({ q: "beach", tz: "Mars/Olympus" }),
    ).toThrow();
  });
});

describe("searchIndexBodySchema", () => {
  it("accepts undefined body", () => {
    expect(searchIndexBodySchema.parse(undefined)).toBeUndefined();
  });

  it("accepts mediaIds", () => {
    expect(searchIndexBodySchema.parse({ mediaIds: ["a", "b"] })).toEqual({
      mediaIds: ["a", "b"],
    });
  });
});
