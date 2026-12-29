export function directoryUpdatePayload(
  name: string,
  email: string,
  isAdmin: boolean,
): { name: string; email: string; isAdmin: boolean } {
  return {
    name: name.trim(),
    email: email.trim(),
    isAdmin,
  };
}
