import type { ReportRow } from "@/services/api";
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
  range: DateRange,
): SeriesComparison[] => {
  const currentYears = new Set<number>();
  for (
    let year = range.start.getFullYear();
    year <= range.end.getFullYear();
    year += 1
  ) {
    currentYears.add(year);
  }
  const previousYears = new Set(Array.from(currentYears, (year) => year - 1));
  const results: SeriesComparison[] = [];

  groups.forEach(({ group, keys }) => {
    let current = 0;
    let previous = 0;
    let paired = false;

    rows.forEach((row) => {
      const entries = keys
        .map((item) => ({ year: item.year, value: row[item.key] }))
        .filter(
          (item): item is { year: number; value: number } =>
            typeof item.value === "number",
        )
        .sort((a, b) => b.year - a.year);

      if (entries.length >= 2) {
        const currentEntry = entries[0];
        const previousEntry = entries.find(
          (item) => item.year === currentEntry.year - 1,
        );
        if (previousEntry) {
          current += currentEntry.value;
          previous += previousEntry.value;
          paired = true;
        }
        return;
      }

      if (entries.length === 1) {
        const entry = entries[0];
        const inCurrent = currentYears.has(entry.year);
        const inPrevious = previousYears.has(entry.year);
        if (inCurrent && !inPrevious) current += entry.value;
        else if (inPrevious && !inCurrent) previous += entry.value;
      }
    });

    if (paired) {
      results.push(toComparison(group, current, previous));
    }
  });

  return results;
};

export function buildSeriesComparison(
  rows: ReportRow[],
  range: DateRange,
): SeriesComparison[] {
  if (rows.length === 0) return [];
  const groups = collectGroups(rows);
  if (groups.length === 0) return [];

  const startYear = range.start.getFullYear();
  const endYear = range.end.getFullYear();
  if (startYear === endYear) {
    return buildSingleYearComparison(rows, groups, startYear);
  }
  return buildMultiYearComparison(rows, groups, range);
}
