import { format } from "date-fns";

/**
 * Clock time for one generation-log entry, or "" when it has no usable time.
 *
 * The server writes entries as `{ at, level, message }`; older rows and tests
 * used `timestamp`. A missing or malformed time must never throw: date-fns
 * `format` raises "Invalid time value" on an invalid Date, which used to take
 * down the whole study page as soon as a job had a log.
 */
export function logEntryTime(entry: { at?: unknown; timestamp?: unknown } | null | undefined): string {
  const raw = entry?.at ?? entry?.timestamp;
  if (typeof raw !== "string" && typeof raw !== "number") return "";
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? "" : format(date, "HH:mm:ss");
}
