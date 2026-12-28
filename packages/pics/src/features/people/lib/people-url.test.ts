import { describe, expect, it } from "vitest";
import {
  PEOPLE_PERSON_QUERY_KEY,
  PEOPLE_SEARCH_QUERY_KEY,
  parsePeopleUrlState,
} from "./people-url";

describe("parsePeopleUrlState", () => {
  it("uses q and person query keys", () => {
    expect(PEOPLE_SEARCH_QUERY_KEY).toBe("q");
    expect(PEOPLE_PERSON_QUERY_KEY).toBe("person");
  });

  it("returns nulls when params are missing", () => {
    expect(parsePeopleUrlState("")).toEqual({ q: null, personId: null });
    expect(parsePeopleUrlState("?sort=uploaded")).toEqual({
      q: null,
      personId: null,
    });
  });

  it("parses search and selected person", () => {
    expect(parsePeopleUrlState("?q=alice&person=42")).toEqual({
      q: "alice",
      personId: 42,
    });
    expect(parsePeopleUrlState("person=7&q=  bob  ")).toEqual({
      q: "bob",
      personId: 7,
    });
  });

  it("ignores invalid person ids", () => {
    expect(parsePeopleUrlState("?person=abc")).toEqual({
      q: null,
      personId: null,
    });
  });
});
