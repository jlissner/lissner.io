export type DateTakenParseResult =
  | { kind: "clear" }
  | { kind: "ok"; at: Date }
  | { kind: "error"; message: string };

export function isoToDateAndTimeInputs(iso: string | null | undefined): {
  date: string;
  time: string;
} {
  if (!iso) return { date: "", time: "" };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: "", time: "" };
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
}

function parseClock(
  timePart: string,
): { hh: number; mm: number; ss: number } | null {
  if (timePart === "") return { hh: 12, mm: 0, ss: 0 };
  const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(timePart);
  if (!match) return null;
  const hh = Number(match[1]);
  const mm = Number(match[2]);
  const ss = match[3] != null ? Number(match[3]) : 0;
  if (
    [hh, mm, ss].some((n) => Number.isNaN(n)) ||
    hh > 23 ||
    mm > 59 ||
    ss > 59
  ) {
    return null;
  }
  return { hh, mm, ss };
}

/** Empty date clears. Missing time defaults to 12:00 in the local timezone. */
export function parseDateTakenForm(
  datePart: string,
  timePart: string,
): DateTakenParseResult {
  const dTrim = datePart.trim();
  const tTrim = timePart.trim();
  if (dTrim === "") {
    if (tTrim !== "") {
      return {
        kind: "error",
        message: "Select a date, or clear the time field before saving.",
      };
    }
    return { kind: "clear" };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dTrim)) {
    return {
      kind: "error",
      message: "Enter a valid date (year, month, and day).",
    };
  }
  const parts = dTrim.split("-").map((s) => Number(s));
  const y = parts[0];
  const mo = parts[1];
  const day = parts[2];
  if (parts.some((n) => Number.isNaN(n))) {
    return {
      kind: "error",
      message: "Enter a valid date (year, month, and day).",
    };
  }
  const clock = parseClock(tTrim);
  if (clock === null) {
    return {
      kind: "error",
      message:
        "Enter a valid time (hours and minutes), or leave time blank to use 12:00 noon on that day.",
    };
  }
  const at = new Date(y, mo - 1, day, clock.hh, clock.mm, clock.ss, 0);
  if (
    at.getFullYear() !== y ||
    at.getMonth() !== mo - 1 ||
    at.getDate() !== day
  ) {
    return {
      kind: "error",
      message:
        "That calendar date is not valid (for example, there is no February 30).",
    };
  }
  return { kind: "ok", at };
}

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

export function errorMessageFromPatchResponse(
  raw: string,
  status: number,
): string {
  if (!raw.trim()) {
    return `Could not save the date (${status}). The server did not return a message.`;
  }
  const parsed = parseJson(raw);
  if (
    parsed !== null &&
    typeof parsed === "object" &&
    "error" in parsed &&
    typeof parsed.error === "string" &&
    parsed.error.trim() !== ""
  ) {
    return parsed.error;
  }
  return `Could not save the date (${status}). ${raw.trim().slice(0, 240)}`;
}

export function parseMediaPatchResponse(
  raw: string,
): { dateTaken: string | null } | null {
  const data = parseJson(raw);
  if (data === null || typeof data !== "object" || !("dateTaken" in data)) {
    return null;
  }
  const dateTaken = data.dateTaken;
  if (typeof dateTaken !== "string" && dateTaken !== null) return null;
  return { dateTaken };
}
