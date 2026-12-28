const trapState = { stack: [] as object[] };

export function registerFocusTrap(token: object): void {
  trapState.stack = [...trapState.stack, token];
}

export function unregisterFocusTrap(token: object): void {
  trapState.stack = trapState.stack.filter((item) => item !== token);
}

export function isTopFocusTrap(token: object): boolean {
  return trapState.stack[trapState.stack.length - 1] === token;
}
