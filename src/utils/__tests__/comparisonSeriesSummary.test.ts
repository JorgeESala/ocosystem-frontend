import { describe, expect, it } from "vitest";
import {
  buildSeriesComparison,
  isYearlyComparisonFrequency,
} from "../comparisonSeriesSummary";
import type { DateRange } from "../dateRangePresets";

const range = (
  start: [number, number, number],
  end: [number, number, number],
): DateRange => ({
  start: new Date(start[0], start[1] - 1, start[2], 12),
  end: new Date(end[0], end[1] - 1, end[2], 12),
});

describe("isYearlyComparisonFrequency", () => {
  it("accepts the three yearly comparison modes only", () => {
    expect(isYearlyComparisonFrequency("daily_custom")).toBe(true);
    expect(isYearlyComparisonFrequency("weekly_custom")).toBe(true);
    expect(isYearlyComparisonFrequency("monthly_custom")).toBe(true);
    expect(isYearlyComparisonFrequency("daily")).toBe(false);
    expect(isYearlyComparisonFrequency("weekly")).toBe(false);
    expect(isYearlyComparisonFrequency("monthly")).toBe(false);
    expect(isYearlyComparisonFrequency("yearly")).toBe(false);
    expect(isYearlyComparisonFrequency("hourly")).toBe(false);
  });
});

describe("buildSeriesComparison", () => {
  it("sums current and previous year values per branch", () => {
    const result = buildSeriesComparison(
      [
        {
          label: "01 dic",
          "Centro 2026": 200,
          "Centro 2025": 100,
          "Norte 2026": 50,
          "Norte 2025": 100,
        },
        {
          label: "02 dic",
          "Centro 2026": 100,
          "Centro 2025": 100,
          "Norte 2026": 50,
          "Norte 2025": 50,
        },
      ],
      range([2026, 12, 1], [2026, 12, 2]),
    );

    expect(result).toEqual([
      {
        group: "Centro",
        current: 300,
        previous: 200,
        variationPct: 50,
      },
      {
        group: "Norte",
        current: 100,
        previous: 150,
        variationPct: ((100 - 150) / 150) * 100,
      },
    ]);
  });

  it("keeps branch and category combinations as separate groups", () => {
    const result = buildSeriesComparison(
      [
        {
          label: "ene",
          "Centro - Pollo 2026": 120,
          "Centro - Pollo 2025": 100,
          "Centro - Huevo 2026": 40,
          "Centro - Huevo 2025": 80,
        },
      ],
      range([2026, 1, 1], [2026, 1, 31]),
    );

    expect(result).toEqual([
      {
        group: "Centro - Pollo",
        current: 120,
        previous: 100,
        variationPct: 20,
      },
      {
        group: "Centro - Huevo",
        current: 40,
        previous: 80,
        variationPct: -50,
      },
    ]);
  });

  it("handles new groups, zeros and missing comparison series", () => {
    const result = buildSeriesComparison(
      [
        {
          label: "ene",
          "Centro 2026": 50,
          "Centro 2025": 0,
          "Norte 2026": 0,
          "Norte 2025": 0,
          "Solo 2026": 30,
        },
      ],
      range([2026, 1, 1], [2026, 1, 31]),
    );

    expect(result).toEqual([
      {
        group: "Centro",
        current: 50,
        previous: 0,
        variationPct: null,
      },
      {
        group: "Norte",
        current: 0,
        previous: 0,
        variationPct: null,
      },
    ]);
  });

  it("pairs years on each row when the range crosses the year boundary", () => {
    const result = buildSeriesComparison(
      [
        { label: "dic", "Centro 2025": 100, "Centro 2024": 80 },
        { label: "ene", "Centro 2026": 200, "Centro 2025": 50 },
        { label: "feb", "Centro 2026": 100, "Centro 2025": 70 },
      ],
      range([2025, 12, 1], [2026, 2, 28]),
    );

    expect(result).toEqual([
      {
        group: "Centro",
        current: 400,
        previous: 200,
        variationPct: 100,
      },
    ]);
  });

  it("skips ambiguous lone values when a range crosses the year boundary", () => {
    const result = buildSeriesComparison(
      [
        { label: "dic", "Centro 2025": 100, "Centro 2024": 80 },
        { label: "ene", "Centro 2025": 40 },
      ],
      range([2025, 12, 1], [2026, 1, 31]),
    );

    expect(result).toEqual([
      {
        group: "Centro",
        current: 100,
        previous: 80,
        variationPct: 25,
      },
    ]);
  });

  it("returns no groups for empty data or keys without a year", () => {
    expect(
      buildSeriesComparison([], range([2026, 1, 1], [2026, 1, 31])),
    ).toEqual([]);
    expect(
      buildSeriesComparison(
        [{ label: "ene", Centro: 100 }],
        range([2026, 1, 1], [2026, 1, 31]),
      ),
    ).toEqual([]);
  });
});
