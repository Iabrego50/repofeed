import { describe, expect, it } from "vitest";
import { format } from "date-fns";
import { logEntryTime } from "./generation-log.ts";

describe("logEntryTime", () => {
  const iso = "2026-11-28T23:08:58.454Z";
  const expected = format(new Date(iso), "HH:mm:ss");

  it("reads the `at` field the server writes", () => {
    expect(logEntryTime({ at: iso })).toBe(expected);
  });

  it("still reads the legacy `timestamp` field", () => {
    expect(logEntryTime({ timestamp: iso })).toBe(expected);
    expect(logEntryTime({ timestamp: new Date(iso).getTime() })).toBe(expected);
  });

  it("returns an empty string instead of throwing when the time is missing or invalid", () => {
    expect(logEntryTime({})).toBe("");
    expect(logEntryTime({ at: "not a date" })).toBe("");
    expect(logEntryTime({ at: null })).toBe("");
    expect(logEntryTime(undefined)).toBe("");
  });
});
