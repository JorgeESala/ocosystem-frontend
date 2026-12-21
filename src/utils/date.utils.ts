export const toLocalDateString = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};
/* =======================
   UI date formatting
======================= */

export const toApiDateRange = (start: Date, end: Date) => {
  const s = new Date(start);
  const e = new Date(end);

  s.setHours(0, 0, 0, 0);
  e.setHours(23, 59, 59, 999);

  return {
    startDate: s.toISOString(),
    endDate: e.toISOString(),
  };
};

export type UiDateFormat = "short" | "long" | "relative";

export const formatDateToISO = (date: Date) => {
  return date.toISOString().substring(0, 10);
};

export const formatUiDate = (
  date: Date,
  format: UiDateFormat = "short",
): string => {
  const today = startOfDay(new Date());
  const target = startOfDay(date);

  if (format === "relative") {
    const diffDays = (target.getTime() - today.getTime()) / 86400000;

    if (diffDays === 0) return "hoy";
    if (diffDays === -1) return "ayer";
    if (diffDays === 1) return "mañana";
  }

  const options: Intl.DateTimeFormatOptions =
    format === "long"
      ? {
          day: "numeric",
          month: "long",
          year: "numeric",
        }
      : {
          day: "2-digit",
          month: "short",
          year: "numeric",
        };

  return new Intl.DateTimeFormat("es-MX", options).format(date);
};

/* =======================
   Human readable dates
======================= */

export type HumanDateFormat = "short" | "long" | "relative";

export const formatHumanDate = (
  input: string | Date,
  format: HumanDateFormat = "short",
): string => {
  const date =
    typeof input === "string" ? new Date(`${input}T00:00:00`) : input;

  const now = new Date();

  if (format === "relative") {
    const diffDays = Math.floor(
      (date.getTime() - startOfDay(now).getTime()) / 86400000,
    );

    if (diffDays === 0) return "hoy";
    if (diffDays === -1) return "ayer";
    if (diffDays === 1) return "mañana";
  }

  const options: Intl.DateTimeFormatOptions =
    format === "long"
      ? {
          day: "numeric",
          month: "long",
          year: "numeric",
        }
      : {
          day: "numeric",
          month: "short",
          year: "numeric",
        };

  return new Intl.DateTimeFormat("es-MX", options).format(date);
};

/* =======================
   Helpers
   ======================= */

const startOfDay = (date: Date): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

export const stringToDate = (date: string): Date => {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day);
};
export const getLastDays = (days: number) => {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - days);
  return { start, end };
};

const daysInMonth = (year: number, month: number): number =>
  new Date(year, month + 1, 0).getDate();

export const countCalendarDaysInclusive = (start: Date, end: Date): number => {
  const startUtc = Date.UTC(
    start.getFullYear(),
    start.getMonth(),
    start.getDate(),
  );
  const endUtc = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
  if (endUtc < startUtc) return 0;
  return Math.round((endUtc - startUtc) / 86400000) + 1;
};

const shiftMonth = (date: Date, months: number): Date => {
  const target = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const day = Math.min(
    date.getDate(),
    daysInMonth(target.getFullYear(), target.getMonth()),
  );
  return new Date(target.getFullYear(), target.getMonth(), day);
};

export const getMonthToDateRange = (now: Date = new Date()) => ({
  start: new Date(now.getFullYear(), now.getMonth(), 1),
  end: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
});

export const getPreviousComparisonRange = (start: Date, end: Date) => {
  const sameMonth =
    start.getFullYear() === end.getFullYear() &&
    start.getMonth() === end.getMonth();
  const isFullMonth =
    start.getDate() === 1 &&
    end.getDate() === daysInMonth(end.getFullYear(), end.getMonth());

  if (sameMonth) {
    const previousMonth = new Date(
      start.getFullYear(),
      start.getMonth() - 1,
      1,
    );
    const previousYear = previousMonth.getFullYear();
    const previousMonthIndex = previousMonth.getMonth();
    const previousLastDay = daysInMonth(previousYear, previousMonthIndex);
    return {
      start: previousMonth,
      end: new Date(
        previousYear,
        previousMonthIndex,
        isFullMonth
          ? previousLastDay
          : Math.min(end.getDate(), previousLastDay),
      ),
    };
  }

  const monthsSpanned =
    (end.getFullYear() - start.getFullYear()) * 12 +
    (end.getMonth() - start.getMonth()) +
    1;
  const isFullBlock =
    start.getDate() === 1 &&
    end.getDate() === daysInMonth(end.getFullYear(), end.getMonth());

  if (isFullBlock) {
    return {
      start: shiftMonth(start, -monthsSpanned),
      end: new Date(start.getFullYear(), start.getMonth(), start.getDate() - 1),
    };
  }

  const dayCount =
    Math.round(
      (Date.UTC(end.getFullYear(), end.getMonth(), end.getDate()) -
        Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())) /
        86400000,
    ) + 1;
  const previousEnd = new Date(
    start.getFullYear(),
    start.getMonth(),
    start.getDate() - 1,
  );
  const previousStart = new Date(
    previousEnd.getFullYear(),
    previousEnd.getMonth(),
    previousEnd.getDate() - (dayCount - 1),
  );
  return { start: previousStart, end: previousEnd };
};

export const getLastCompleteMonthRange = (now: Date = new Date()) => {
  const previousMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  return {
    start: previousMonth,
    end: new Date(
      previousMonth.getFullYear(),
      previousMonth.getMonth(),
      daysInMonth(previousMonth.getFullYear(), previousMonth.getMonth()),
    ),
  };
};
export const getDayName = (dateString: string): string => {
  const date = new Date(dateString + "T00:00:00"); // Añadimos la hora para evitar desfases de zona horaria
  return new Intl.DateTimeFormat("es-MX", { weekday: "long" }).format(date);
};

const toDate = (input: string | Date): Date =>
  typeof input === "string" ? new Date(`${input}T00:00:00`) : input;

export const formatDayMonth = (input: string | Date): string =>
  new Intl.DateTimeFormat("es-MX", {
    day: "numeric",
    month: "short",
  }).format(toDate(input));

export const formatWeekdayDayMonth = (input: string | Date): string => {
  const date = toDate(input);
  const weekday = new Intl.DateTimeFormat("es-MX", { weekday: "short" })
    .format(date)
    .replace(".", "");
  return `${weekday} ${formatDayMonth(date)}`;
};

export const formatDateRange = (start: Date, end: Date): string => {
  const sameYear = start.getFullYear() === end.getFullYear();
  const sameMonth = sameYear && start.getMonth() === end.getMonth();
  const sameDay = sameMonth && start.getDate() === end.getDate();

  if (sameDay) {
    return `${formatDayMonth(end)} ${end.getFullYear()}`;
  }

  if (sameMonth) {
    const month = new Intl.DateTimeFormat("es-MX", { month: "short" }).format(
      end,
    );
    return `${start.getDate()} – ${end.getDate()} ${month} ${end.getFullYear()}`;
  }

  if (sameYear) {
    return `${formatDayMonth(start)} – ${formatDayMonth(end)} ${end.getFullYear()}`;
  }

  return `${formatDayMonth(start)} ${start.getFullYear()} – ${formatDayMonth(end)} ${end.getFullYear()}`;
};

export const formatFullDate = (dateString: string): string => {
  const date = new Date(dateString + "T00:00:00");
  const dayName = getDayName(dateString);
  const dayNumber = date.getDate();
  const month = new Intl.DateTimeFormat("es-MX", { month: "short" }).format(
    date,
  );

  // Capitalizamos la primera letra
  return `${dayName.charAt(0).toUpperCase() + dayName.slice(1)}, ${dayNumber} ${month}`;
};
