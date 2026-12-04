import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  endOfMonth,
  isSameDay,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from "date-fns";

export interface DateRange {
  start: Date;
  end: Date;
}

export type DateRangePresetId =
  | "today"
  | "yesterday"
  | "last7"
  | "last14"
  | "last30"
  | "last90"
  | "thisWeek"
  | "lastWeek"
  | "thisMonth"
  | "lastMonth";

export interface DateRangePresetGroup {
  label: string;
  ids: DateRangePresetId[];
}

export const DATE_RANGE_PRESET_LABELS: Record<DateRangePresetId, string> = {
  today: "Hoy",
  yesterday: "Ayer",
  last7: "7D",
  last14: "14D",
  last30: "30D",
  last90: "90D",
  thisWeek: "Esta semana",
  lastWeek: "Semana pasada",
  thisMonth: "Este mes",
  lastMonth: "Mes pasado",
};

export const DATE_RANGE_PRESET_GROUPS: DateRangePresetGroup[] = [
  {
    label: "Días",
    ids: ["today", "yesterday", "last7", "last14", "last30", "last90"],
  },
  { label: "Semanas", ids: ["thisWeek", "lastWeek"] },
  { label: "Meses", ids: ["thisMonth", "lastMonth"] },
];

export const REPORT_DATE_PRESETS: DateRangePresetId[] = [
  "today",
  "last7",
  "last14",
  "last30",
  "last90",
  "lastMonth",
];

export const DASHBOARD_DATE_PRESETS: DateRangePresetId[] = [
  "today",
  "last7",
  "last30",
  "lastMonth",
];

export const COMPARISON_DATE_PRESETS: DateRangePresetId[] = [
  "today",
  "last7",
  "last30",
  "thisMonth",
  "lastMonth",
];

const asRange = (start: Date, end: Date): DateRange => ({
  start: startOfDay(start),
  end: startOfDay(end),
});

const weekStart = (now: Date) => startOfWeek(now, { weekStartsOn: 1 });

const lastDayOfMonth = (date: Date) => startOfDay(endOfMonth(date));

const resolveRollingDays = (days: number, now: Date): DateRange => {
  const end = startOfDay(now);
  return asRange(addDays(end, -(days - 1)), end);
};

export const resolvePreset = (
  id: DateRangePresetId,
  now: Date = new Date(),
): DateRange => {
  const today = startOfDay(now);

  switch (id) {
    case "today":
      return asRange(today, today);
    case "yesterday": {
      const day = addDays(today, -1);
      return asRange(day, day);
    }
    case "last7":
      return resolveRollingDays(7, now);
    case "last14":
      return resolveRollingDays(14, now);
    case "last30":
      return resolveRollingDays(30, now);
    case "last90":
      return resolveRollingDays(90, now);
    case "thisWeek":
      return asRange(weekStart(now), today);
    case "lastWeek": {
      const currentWeekStart = weekStart(now);
      return asRange(
        addDays(currentWeekStart, -7),
        addDays(currentWeekStart, -1),
      );
    }
    case "thisMonth":
      return asRange(startOfMonth(now), today);
    case "lastMonth": {
      const start = startOfMonth(addMonths(now, -1));
      return asRange(start, lastDayOfMonth(start));
    }
  }
};

export const shiftRangeByLength = (
  current: DateRange,
  direction: -1 | 1,
  now: Date = new Date(),
): DateRange | null => {
  const today = startOfDay(now);
  const days = differenceInCalendarDays(current.end, current.start) + 1;
  const start = addDays(current.start, days * direction);
  const end = addDays(current.end, days * direction);

  if (direction === 1 && startOfDay(end) > today) return null;
  return asRange(start, end);
};

export const shiftPresetRange = (
  current: DateRange,
  id: DateRangePresetId,
  direction: -1 | 1,
  now: Date = new Date(),
): DateRange | null => {
  const today = startOfDay(now);

  if (id === "thisWeek" || id === "lastWeek") {
    const start = addDays(current.start, 7 * direction);
    const end = addDays(start, 6);

    if (start > today) return null;
    return asRange(start, end > today ? today : end);
  }

  if (id === "thisMonth" || id === "lastMonth") {
    const target = startOfMonth(addMonths(current.start, direction));

    if (target > startOfMonth(today)) return null;

    const isCurrentMonth = isSameDay(target, startOfMonth(today));
    return asRange(target, isCurrentMonth ? today : lastDayOfMonth(target));
  }

  return shiftRangeByLength(current, direction, now);
};

export const matchesPreset = (
  range: DateRange,
  id: DateRangePresetId,
  now: Date = new Date(),
): boolean => {
  const preset = resolvePreset(id, now);
  return (
    isSameDay(range.start, preset.start) && isSameDay(range.end, preset.end)
  );
};

export const findMatchingPreset = (
  range: DateRange,
  now: Date = new Date(),
): DateRangePresetId | null => {
  const match = DATE_RANGE_PRESET_GROUPS.flatMap((group) => group.ids).find(
    (id) => matchesPreset(range, id, now),
  );
  return match ?? null;
};
