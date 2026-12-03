import { describe, expect, it } from "vitest";
import {
  currentAccountDateRange,
  expandRangeToInclude,
  isStaleRollingRange,
  resolveAccountDateRange,
} from "./accountDateRange";

const date = (value: string) => new Date(`${value}T00:00:00`);

describe("accountDateRange", () => {
  it("detects a stale rolling 30-day range", () => {
    expect(
      isStaleRollingRange(
        date("2026-11-02"),
        date("2026-12-02"),
        date("2026-12-03"),
      ),
    ).toBe(true);
    expect(
      isStaleRollingRange(
        date("2026-11-03"),
        date("2026-12-03"),
        date("2026-12-03"),
      ),
    ).toBe(false);
    expect(
      isStaleRollingRange(
        date("2026-10-01"),
        date("2026-10-31"),
        date("2026-12-03"),
      ),
    ).toBe(false);
  });

  it("uses a fresh range for a stale default saved in the URL", () => {
    const today = date("2026-12-03");
    const fallback = { start: date("2026-11-03"), end: today };

    expect(
      resolveAccountDateRange("2026-11-02", "2026-12-02", fallback, today),
    ).toBe(fallback);
  });

  it("uses the fresh range when the URL is marked as recent", () => {
    const today = date("2026-12-03");
    const fallback = { start: date("2026-11-03"), end: today };

    expect(
      resolveAccountDateRange(
        "2026-10-01",
        "2026-10-31",
        fallback,
        today,
        true,
      ),
    ).toBe(fallback);
  });

  it("keeps a non-default range saved in the URL", () => {
    const today = date("2026-12-03");
    const fallback = { start: date("2026-11-03"), end: today };
    const resolved = resolveAccountDateRange(
      "2026-11-01",
      "2026-11-30",
      fallback,
      today,
    );

    expect(resolved.start).toEqual(date("2026-11-01"));
    expect(resolved.end).toEqual(date("2026-11-30"));
  });

  it("expands a range to include a created account date", () => {
    const range = { start: date("2026-11-02"), end: date("2026-12-02") };
    const expanded = expandRangeToInclude(range, date("2026-12-03"));

    expect(expanded.end).toEqual(date("2026-12-03"));
    expect(expanded.start).toEqual(range.start);
  });

  it("ignores an invalid created date", () => {
    const range = { start: date("2026-11-02"), end: date("2026-12-02") };
    const expanded = expandRangeToInclude(range, new Date("invalid"));

    expect(expanded).toBe(range);
  });

  it("builds the current account range from today", () => {
    const range = currentAccountDateRange();

    expect(range.end.getTime()).toBeGreaterThan(range.start.getTime());
    expect(range.end.getDate()).toBe(new Date().getDate());
  });
});
