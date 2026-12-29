import { describe, expect, it } from "vitest";
import {
  shouldReconnectOnClose,
  shouldReplaceActivitySocket,
} from "./activity-socket";

describe("shouldReconnectOnClose", () => {
  it("ignores close from a socket that is no longer current", () => {
    const current = { id: "new" };
    const closed = { id: "old" };
    expect(shouldReconnectOnClose(current, closed, false)).toBe(false);
  });

  it("reconnects when the current socket closes", () => {
    const socket = { id: "live" };
    expect(shouldReconnectOnClose(socket, socket, false)).toBe(true);
  });

  it("does not reconnect after unmount", () => {
    const socket = { id: "live" };
    expect(shouldReconnectOnClose(socket, socket, true)).toBe(false);
  });
});

describe("shouldReplaceActivitySocket", () => {
  it("does not replace a socket that is open or connecting", () => {
    expect(shouldReplaceActivitySocket(WebSocket.OPEN)).toBe(false);
    expect(shouldReplaceActivitySocket(WebSocket.CONNECTING)).toBe(false);
  });

  it("replaces a missing, closing, or closed socket", () => {
    expect(shouldReplaceActivitySocket(null)).toBe(true);
    expect(shouldReplaceActivitySocket(WebSocket.CLOSING)).toBe(true);
    expect(shouldReplaceActivitySocket(WebSocket.CLOSED)).toBe(true);
  });
});
