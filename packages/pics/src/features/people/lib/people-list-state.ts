export function shouldClearMissingPerson(args: {
  loading: boolean;
  loadFailed: boolean;
  selectedId: number | null;
  people: Array<{ id: number }>;
}): boolean {
  if (args.loading || args.loadFailed || args.selectedId == null) return false;
  return !args.people.some((person) => person.id === args.selectedId);
}
