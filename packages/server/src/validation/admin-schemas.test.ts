import { describe, expect, it } from "vitest";
import { peopleDirectoryUpdateBodySchema } from "./admin-schemas.js";

describe("peopleDirectoryUpdateBodySchema", () => {
  it("leaves omitted isAdmin undefined so an update cannot demote by default", () => {
    expect(
      peopleDirectoryUpdateBodySchema.parse({ name: "Ada" }).isAdmin,
    ).toBeUndefined();
  });

  it("keeps an explicit blank email so login can be revoked", () => {
    expect(
      peopleDirectoryUpdateBodySchema.parse({ name: "Ada", email: "" }).email,
    ).toBe("");
  });
});
