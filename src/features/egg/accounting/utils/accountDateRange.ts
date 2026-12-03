import { getLastDays } from "@/utils/date.utils";

export interface DateRangeLike {
  start: Date;
  end: Date;
}

const startOfDay = (date: Date): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

const isSameDay = (left: Date, right: Date): boolean =>
  left.getFullYear() === right.getFullYear() &&
  left.getMonth() === right.getMonth() &&
  left.getDate() === right.getDate();

export const isStaleRollingRange = (
  start: Date,
  end: Date,
  today = new Date(),
): boolean => {
  const yesterday = startOfDay(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const expectedStart = new Date(end);
  expectedStart.setDate(expectedStart.getDate() - 30);
  return isSameDay(end, yesterday) && isSameDay(start, expectedStart);
};

export const resolveAccountDateRange = (
  from: string | null,
  to: string | null,
  defaultRange: DateRangeLike,
  today = new Date(),
  recentMarker = false,
): DateRangeLike => {
  if (recentMarker) return defaultRange;
  if (!from || !to) return defaultRange;

  const start = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return defaultRange;
  }

  if (isStaleRollingRange(start, end, today)) {
    return defaultRange;
  }

  return { start, end };
};

export const expandRangeToInclude = (
  range: DateRangeLike,
  date: Date,
): DateRangeLike => {
  if (Number.isNaN(date.getTime())) return range;
  return {
    start: date < range.start ? date : range.start,
    end: date > range.end ? date : range.end,
  };
};

export const currentAccountDateRange = (): DateRangeLike => {
  const { start } = getLastDays(30);
  const end = new Date();
  start.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);
  return { start, end };
};
