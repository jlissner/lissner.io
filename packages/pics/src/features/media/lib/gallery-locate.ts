import type { TimelineDayCount } from "@lissner/shared";

/** Same `YYYY-MM-DD` bucket the timeline API uses for the caller zone. */
export function galleryDayKey(iso: string, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(iso));
  const part = (type: string): string =>
    parts.find((p) => p.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function dayIndexRange(
  days: TimelineDayCount[],
  dayKey: string,
): { start: number; count: number } | null {
  const index = days.findIndex((day) => day.day === dayKey);
  if (index < 0) return null;
  const start = days.slice(0, index).reduce((n, day) => n + day.count, 0);
  return { start, count: days[index]!.count };
}

export function pageIndicesForIndexRange(
  start: number,
  count: number,
  pageSize: number,
): number[] {
  if (count <= 0) return [];
  const firstPage = Math.floor(start / pageSize);
  const lastPage = Math.floor((start + count - 1) / pageSize);
  return Array.from(
    { length: lastPage - firstPage + 1 },
    (_, i) => firstPage + i,
  );
}

export function itemSortInstant(
  item: { dateTaken?: string | null; uploadedAt: string },
  sortBy: "uploaded" | "taken",
): string {
  return sortBy === "uploaded"
    ? item.uploadedAt
    : (item.dateTaken ?? item.uploadedAt);
}
