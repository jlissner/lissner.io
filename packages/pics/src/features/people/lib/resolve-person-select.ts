export async function resolvePersonSelectId(
  value: number | { createName: string },
  createPerson: (name: string) => Promise<{ id: number }>,
): Promise<number> {
  if (typeof value === "number") return value;
  const created = await createPerson(value.createName);
  return created.id;
}
