import { z } from "zod";

/** `Intl` throws RangeError for unknown zones; that is the only reliable check. */
const isSupportedTimeZone = (tz: string): boolean => {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};

/**
 * IANA zone name for day bucketing. Validated here so an unknown zone is a 400
 * rather than a Postgres error inside `AT TIME ZONE`.
 */
export const timeZoneSchema = z
  .string()
  .min(1)
  .refine(isSupportedTimeZone, "Unknown IANA time zone")
  .default("UTC");
