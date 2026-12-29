import { addDays, differenceInCalendarDays } from "date-fns";
import type { Frequency, ReportRow } from "@/services/api";
import type { DateRange } from "@/utils/dateRangePresets";

export interface SeriesComparison {
  group: string;
  current: number;
  previous: number;
  variationPct: number | null;
}

type SeriesKey = {
  key: string;
  group: string;
  year: number;
};

type GroupSeries = {
  group: string;
  keys: SeriesKey[];
};

export function isYearlyComparisonFrequency(frequency: string): boolean {
  return (
    frequency === "daily_custom" ||
    frequency === "weekly_custom" ||
    frequency === "monthly_custom"
  );
}

const parseSeriesKey = (
  key: string,
): { group: string; year: number } | null => {
  const match = key.match(/^(.*\S)\s+(\d{4})$/);
  if (!match) return null;
  return { group: match[1].trim(), year: Number(match[2]) };
};

const sumSeries = (rows: ReportRow[], key: string): number =>
  rows.reduce((total, row) => {
    const value = row[key];
    return total + (typeof value === "number" ? value : 0);
  }, 0);

const toComparison = (
  group: string,
  current: number,
  previous: number,
): SeriesComparison => ({
  group,
  current,
  previous,
  variationPct: previous === 0 ? null : ((current - previous) / previous) * 100,
});

const collectGroups = (rows: ReportRow[]): GroupSeries[] => {
  const groups = new Map<string, GroupSeries>();
  const seen = new Set<string>();

  rows.forEach((row) => {
    Object.keys(row).forEach((key) => {
      if (key === "label" || seen.has(key)) return;
      seen.add(key);
      const parsed = parseSeriesKey(key);
      if (!parsed) return;

      const series: SeriesKey = { key, ...parsed };
      const existing = groups.get(parsed.group);
      if (existing) {
        existing.keys.push(series);
      } else {
        groups.set(parsed.group, { group: parsed.group, keys: [series] });
      }
    });
  });

  return Array.from(groups.values());
};

const alignedWeekOfYear = (date: Date): number => {
  const yearStart = new Date(date.getFullYear(), 0, 1);
  const dayOfYear = differenceInCalendarDays(date, yearStart) + 1;
  return Math.floor((dayOfYear - 1) / 7) + 1;
};

const segmentYearsForRange = (
  range: DateRange,
  frequency: Frequency,
): number[] | null => {
  const days = differenceInCalendarDays(range.end, range.start) + 1;
  if (days < 1) return null;

  if (frequency === "daily_custom") {
    if (days > 365) return null;
    return Array.from({ length: days }, (_, index) =>
      addDays(range.start, index).getFullYear(),
    );
  }

  if (frequency === "weekly_custom") {
    const segmentCount = Math.ceil(days / 7);
    const weeks = new Set<number>();
    const years: number[] = [];
    for (let index = 0; index < segmentCount; index += 1) {
      const start = addDays(range.start, index * 7);
      const week = alignedWeekOfYear(start);
      if (weeks.has(week)) return null;
      weeks.add(week);
      years.push(start.getFullYear());
    }
    return years;
  }

  if (frequency === "monthly_custom") {
    const startYear = range.start.getFullYear();
    const startMonth = range.start.getMonth();
    const endYear = range.end.getFullYear();
    const endMonth = range.end.getMonth();
    const months = (endYear - startYear) * 12 + (endMonth - startMonth) + 1;
    if (months < 1 || months > 12) return null;
    return Array.from({ length: months }, (_, index) =>
      new Date(startYear, startMonth + index, 1).getFullYear(),
    );
  }

  return null;
};

const buildSingleYearComparison = (
  rows: ReportRow[],
  groups: GroupSeries[],
  year: number,
): SeriesComparison[] =>
  groups.flatMap(({ group, keys }) => {
    const currentKey = keys.find((item) => item.year === year)?.key;
    const previousKey = keys.find((item) => item.year === year - 1)?.key;
    if (!currentKey || !previousKey) return [];
    return [
      toComparison(
        group,
        sumSeries(rows, currentKey),
        sumSeries(rows, previousKey),
      ),
    ];
  });

const buildMultiYearComparison = (
  rows: ReportRow[],
  groups: GroupSeries[],
  segmentYears: number[],
): SeriesComparison[] => {
  const results: SeriesComparison[] = [];

  groups.forEach(({ group, keys }) => {
    const keyForYear = new Map(keys.map((item) => [item.year, item.key]));
    let current = 0;
    let previous = 0;
    let sawCurrent = false;
    let sawPrevious = false;

    rows.forEach((row, index) => {
      if (index < segmentYears.length) {
        const year = segmentYears[index];
        const currentKey = keyForYear.get(year);
        const previousKey = keyForYear.get(year - 1);
        const currentValue = currentKey ? row[currentKey] : undefined;
        if (typeof currentValue === "number") {
          current += currentValue;
          sawCurrent = true;
        }
        const previousValue = previousKey ? row[previousKey] : undefined;
        if (typeof previousValue === "number") {
          previous += previousValue;
          sawPrevious = true;
        }
        return;
      }

      keys.forEach(({ key }) => {
        const value = row[key];
        if (typeof value === "number") {
          previous += value;
          sawPrevious = true;
        }
      });
    });

    if (sawCurrent && sawPrevious) {
      results.push(toComparison(group, current, previous));
    }
  });

  return results;
};

export function buildSeriesComparison(
  rows: ReportRow[],
  range: DateRange,
  frequency: Frequency,
): SeriesComparison[] {
  if (rows.length === 0 || !isYearlyComparisonFrequency(frequency)) return [];
  const groups = collectGroups(rows);
  if (groups.length === 0) return [];

  const startYear = range.start.getFullYear();
  const endYear = range.end.getFullYear();
  if (startYear === endYear) {
    return buildSingleYearComparison(rows, groups, startYear);
  }

  const segmentYears = segmentYearsForRange(range, frequency);
  if (!segmentYears) return [];
  return buildMultiYearComparison(rows, groups, segmentYears);
}
