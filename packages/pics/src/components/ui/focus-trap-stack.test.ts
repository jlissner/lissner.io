import { describe, expect, it } from "vitest";
import {
  isTopFocusTrap,
  registerFocusTrap,
  unregisterFocusTrap,
} from "./focus-trap-stack";

describe("focus trap stack", () => {
  it("treats the latest registered trap as topmost", () => {
    const viewer = {};
    const confirm = {};
    registerFocusTrap(viewer);
    registerFocusTrap(confirm);
    expect(isTopFocusTrap(confirm)).toBe(true);
    expect(isTopFocusTrap(viewer)).toBe(false);
    unregisterFocusTrap(confirm);
    expect(isTopFocusTrap(viewer)).toBe(true);
    unregisterFocusTrap(viewer);
  });
});
