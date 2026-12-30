import type {
  PeriodPreset,
  PeriodRange,
} from "@/features/executive-dashboard/types/executiveDashboard.types";

function localDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function fromIsoDate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function addDays(date: Date, amount: number): Date {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  result.setDate(result.getDate() + amount);
  return result;
}

function rangeWithPrevious(start: Date, end: Date): PeriodRange {
  const currentDays =
    Math.round(
      (Date.UTC(end.getFullYear(), end.getMonth(), end.getDate()) -
        Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())) /
        86_400_000,
    ) + 1;
  const previousEnd = addDays(start, -1);
  const previousStart = addDays(previousEnd, -(currentDays - 1));

  return {
    start: localDateString(start),
    end: localDateString(end),
    previousStart: localDateString(previousStart),
    previousEnd: localDateString(previousEnd),
  };
}

export function getPeriodRange(
  preset: PeriodPreset,
  now = new Date(),
): PeriodRange {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (preset === "7D" || preset === "30D") {
    const days = preset === "7D" ? 7 : 30;
    return rangeWithPrevious(addDays(today, -(days - 1)), today);
  }

  if (preset === "month") {
    return rangeWithPrevious(
      new Date(today.getFullYear(), today.getMonth(), 1),
      today,
    );
  }

  const start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const end = new Date(today.getFullYear(), today.getMonth(), 0);
  return rangeWithPrevious(start, end);
}

function shortDate(value: string): string {
  return fromIsoDate(value).toLocaleDateString("es-MX", {
    day: "numeric",
    month: "short",
  });
}

export function formatPeriodComparison(range: PeriodRange): string {
  const endWithYear = fromIsoDate(range.end).toLocaleDateString("es-MX", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return `${shortDate(range.start)} – ${endWithYear} · vs. ${shortDate(range.previousStart)} – ${shortDate(range.previousEnd)}`;
}
