import { describe, expect, it } from "vitest";
import { isIntegerColumn } from "./data-explorer-columns";

/** Bug: Postgres `integer` was treated as text because the check looked for `INT`. */
describe("isIntegerColumn", () => {
  it("accepts Postgres integer type names", () => {
    expect(isIntegerColumn("integer")).toBe(true);
    expect(isIntegerColumn("bigint")).toBe(true);
    expect(isIntegerColumn("smallint")).toBe(true);
  });

  it("rejects non-integer types", () => {
    expect(isIntegerColumn("text")).toBe(false);
    expect(isIntegerColumn("interval")).toBe(false);
  });
});
