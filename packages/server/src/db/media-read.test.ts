import { describe, expect, it } from "vitest";
import { getDayCounts, sqlLocalDay } from "./media-read.js";

describe("sqlLocalDay", () => {
  it("buckets by the caller's zone, not the server's", () => {
    expect(sqlLocalDay("uploaded_at")).toBe(
      "TO_CHAR((uploaded_at AT TIME ZONE ?)::date, 'YYYY-MM-DD')",
    );
  });

  it("keeps the day as text so node-pg cannot reinterpret a bare date", () => {
    expect(sqlLocalDay("COALESCE(m.date_taken, m.uploaded_at)")).toContain(
      "TO_CHAR(",
    );
  });
});

describe("getDayCounts", () => {
  it("returns YYYY-MM-DD keys with positive counts, newest first", async () => {
    const days = await getDayCounts("uploaded", "UTC");
    expect(Array.isArray(days)).toBe(true);
    for (const { day, count } of days) {
      expect(day).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(count).toBeGreaterThan(0);
    }
    const keys = days.map((d) => d.day);
    expect(keys).toEqual([...keys].sort((a, b) => b.localeCompare(a)));
  });
});
