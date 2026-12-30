import { describe, expect, it } from "vitest";
import { getPeriodRange } from "@/features/executive-dashboard/utils/periods";

describe("getPeriodRange", () => {
  const now = new Date(2026, 11, 29, 12);

  it("uses the last seven inclusive days by default", () => {
    expect(getPeriodRange("7D", now)).toEqual({
      start: "2026-12-23",
      end: "2026-12-29",
      previousStart: "2026-12-16",
      previousEnd: "2026-12-22",
    });
  });

  it("uses equal-length ranges for 30 days", () => {
    expect(getPeriodRange("30D", now)).toEqual({
      start: "2026-11-30",
      end: "2026-12-29",
      previousStart: "2026-10-31",
      previousEnd: "2026-11-29",
    });
  });

  it("compares month to date with the preceding equal-length period", () => {
    expect(getPeriodRange("month", now)).toEqual({
      start: "2026-12-01",
      end: "2026-12-29",
      previousStart: "2026-11-02",
      previousEnd: "2026-11-30",
    });
  });

  it("compares the prior calendar month with an equal-length preceding range", () => {
    expect(getPeriodRange("previousMonth", now)).toEqual({
      start: "2026-11-01",
      end: "2026-11-30",
      previousStart: "2026-10-02",
      previousEnd: "2026-10-31",
    });
  });
});
