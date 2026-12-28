import { describe, expect, it } from "vitest";
import { peopleQueryKey } from "./people-query-key";

describe("peopleQueryKey", () => {
  it("is the shared people list cache key", () => {
    expect(peopleQueryKey).toEqual(["people"]);
  });
});
