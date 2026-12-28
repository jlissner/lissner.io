import { describe, expect, it } from "vitest";
import { shouldConfirmPersonDelete } from "./person-delete-confirm";

describe("shouldConfirmPersonDelete", () => {
  it("skips confirm below two face tags", () => {
    expect(shouldConfirmPersonDelete(0)).toBe(false);
    expect(shouldConfirmPersonDelete(1)).toBe(false);
  });

  it("requires confirm at two or more face tags", () => {
    expect(shouldConfirmPersonDelete(2)).toBe(true);
    expect(shouldConfirmPersonDelete(10)).toBe(true);
  });
});
