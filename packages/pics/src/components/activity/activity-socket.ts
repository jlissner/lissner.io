export function shouldReconnectOnClose(
  current: unknown,
  closed: unknown,
  cancelled: boolean,
): boolean {
  return !cancelled && current === closed;
}

export function shouldReplaceActivitySocket(
  readyState: number | null,
): boolean {
  if (readyState == null) return true;
  return readyState !== WebSocket.OPEN && readyState !== WebSocket.CONNECTING;
}
