import { afterEach, describe, expect, it, vi } from "vitest";
import { recentClientReportRange } from "./clientReportRange";

describe("recentClientReportRange", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns the last 30 days up to today", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 2, 12, 0, 0));

    const range = recentClientReportRange();

    expect(range.to).toBe("2026-12-02");
    expect(range.from).toBe("2026-11-02");
  });
});
