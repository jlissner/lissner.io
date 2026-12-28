import { describe, expect, it } from "vitest";
import {
  parseDateTakenForm,
  parseMediaPatchResponse,
} from "./media-viewer-date-taken";

describe("parseDateTakenForm", () => {
  it("clears when both fields are empty", () => {
    expect(parseDateTakenForm("", "")).toEqual({ kind: "clear" });
  });

  it("defaults a missing time to noon", () => {
    const parsed = parseDateTakenForm("2024-06-15", "");
    expect(parsed.kind).toBe("ok");
    if (parsed.kind !== "ok") return;
    expect(parsed.at.getFullYear()).toBe(2024);
    expect(parsed.at.getMonth()).toBe(5);
    expect(parsed.at.getDate()).toBe(15);
    expect(parsed.at.getHours()).toBe(12);
  });

  it("rejects an impossible calendar date", () => {
    expect(parseDateTakenForm("2024-02-30", "").kind).toBe("error");
  });
});

describe("parseMediaPatchResponse", () => {
  it("reads a nullable dateTaken", () => {
    expect(parseMediaPatchResponse('{"dateTaken":null}')).toEqual({
      dateTaken: null,
    });
  });
});
