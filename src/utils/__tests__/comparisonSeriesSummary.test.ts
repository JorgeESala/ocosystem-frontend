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
      "daily_custom",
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
      "monthly_custom",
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
      "monthly_custom",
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
      "monthly_custom",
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

  it("counts weekly rows with drifted labels on both sides", () => {
    const result = buildSeriesComparison(
      [
        { label: "S51", "Centro 2026": 100, "Centro 2025": 90 },
        { label: "S52", "Centro 2026": 110, "Centro 2025": 95 },
        { label: "S1", "Centro 2027": 120, "Centro 2026": 100 },
        { label: "S2", "Centro 2027": 130, "Centro 2026": 105 },
        { label: "S53", "Centro 2026": 15 },
      ],
      range([2026, 12, 21], [2027, 1, 17]),
      "weekly_custom",
    );

    expect(result).toEqual([
      {
        group: "Centro",
        current: 460,
        previous: 405,
        variationPct: (55 / 405) * 100,
      },
    ]);
  });

  it("keeps weekly comparisons when each side only has a lone row", () => {
    const result = buildSeriesComparison(
      [
        { label: "S53", "Centro 2026": 100 },
        { label: "S52", "Centro 2025": 80 },
      ],
      range([2026, 12, 28], [2027, 1, 3]),
      "weekly_custom",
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

  it("hides comparisons for ranges longer than a year", () => {
    expect(
      buildSeriesComparison(
        [
          {
            label: "01 jul",
            "Centro 2025": 100,
            "Centro 2024": 80,
            "Centro 2026": 50,
            "Centro 2023": 70,
          },
        ],
        range([2024, 7, 1], [2026, 6, 30]),
        "daily_custom",
      ),
    ).toEqual([]);
    expect(
      buildSeriesComparison(
        [
          {
            label: "ene",
            "Centro 2026": 100,
            "Centro 2025": 80,
          },
        ],
        range([2025, 1, 1], [2026, 1, 31]),
        "monthly_custom",
      ),
    ).toEqual([]);
  });

  it("hides weekly comparisons when segment labels repeat", () => {
    expect(
      buildSeriesComparison(
        [{ label: "S5", "Centro 2026": 100, "Centro 2025": 80 }],
        range([2026, 2, 1], [2027, 1, 31]),
        "weekly_custom",
      ),
    ).toEqual([]);
  });

  it("returns no groups for empty data or keys without a year", () => {
    expect(
      buildSeriesComparison(
        [],
        range([2026, 1, 1], [2026, 1, 31]),
        "daily_custom",
      ),
    ).toEqual([]);
    expect(
      buildSeriesComparison(
        [{ label: "ene", Centro: 100 }],
        range([2026, 1, 1], [2026, 1, 31]),
        "daily_custom",
      ),
    ).toEqual([]);
  });
});
