export function visiblePeopleCount(
  pageCount: number,
  selectedIndex: number,
): number {
  if (selectedIndex < 0) return pageCount;
  return Math.max(pageCount, selectedIndex + 1);
}
