const RECYCLE_BIN_PAGE_SIZE = 200;

export function recycleBinListParams(offset: number): {
  limit: number;
  offset: number;
} {
  return { limit: RECYCLE_BIN_PAGE_SIZE, offset };
}

export function recycleBinHasPages(total: number): boolean {
  return total > RECYCLE_BIN_PAGE_SIZE;
}

export function recycleBinPrevOffset(offset: number): number {
  return Math.max(0, offset - RECYCLE_BIN_PAGE_SIZE);
}

export function recycleBinNextOffset(offset: number, total: number): number {
  const next = offset + RECYCLE_BIN_PAGE_SIZE;
  return next < total ? next : offset;
}

export function recycleBinCanGoPrev(offset: number): boolean {
  return offset > 0;
}

export function recycleBinCanGoNext(offset: number, total: number): boolean {
  return offset + RECYCLE_BIN_PAGE_SIZE < total;
}

export function recycleBinRangeLabel(
  offset: number,
  itemCount: number,
  total: number,
): string {
  if (total === 0 || itemCount === 0) return `${total} item(s)`;
  return `${offset + 1}–${Math.min(offset + itemCount, total)} of ${total}`;
}

export function recycleBinOffsetAfterPage(
  offset: number,
  itemCount: number,
  total: number,
): number {
  if (itemCount > 0) return offset;
  if (offset === 0 || total === 0) return 0;
  return recycleBinPrevOffset(offset);
}
