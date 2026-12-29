import { describe, expect, it } from "vitest";
import { directoryUpdatePayload } from "./directory-update";

describe("directoryUpdatePayload", () => {
  it("always sends isAdmin, including when email is blank", () => {
    expect(directoryUpdatePayload("Ada", "", true)).toEqual({
      name: "Ada",
      email: "",
      isAdmin: true,
    });
  });

  it("sends the trimmed email and admin flag", () => {
    expect(directoryUpdatePayload("Ada", "  ada@example.com  ", false)).toEqual(
      {
        name: "Ada",
        email: "ada@example.com",
        isAdmin: false,
      },
    );
  });
});
