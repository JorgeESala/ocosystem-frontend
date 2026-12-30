import type { BranchesDashboardDailyDTO } from "@/features/branches/dashboard/api/branchesDashboard.types";
import type { WeeklySalesData } from "@/features/batch/types.batch";
import type {
  ExecutiveTrendPoint,
  ExecutiveUnitCode,
} from "@/features/executive-dashboard/types/executiveDashboard.types";

export interface TrendSourceData {
  units: ExecutiveUnitCode[];
  branchesDaily?: BranchesDashboardDailyDTO[] | null;
  liveChickenWeekly?: WeeklySalesData[] | null;
  eggWeekly?: WeeklySalesData[] | null;
}

function getWeekStart(value: string): string {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  const date = new Date(year, month - 1, day);
  const daysFromMonday = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - daysFromMonday);

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function buildTrendData(source: TrendSourceData): ExecutiveTrendPoint[] {
  const points = new Map<string, ExecutiveTrendPoint>();
  const getPoint = (period: string) => {
    const existing = points.get(period);
    if (existing) return existing;

    const next: ExecutiveTrendPoint = { period };
    points.set(period, next);
    return next;
  };

  if (source.units.includes("BRANCHES")) {
    for (const day of source.branchesDaily ?? []) {
      const point = getPoint(getWeekStart(day.day));
      point.BRANCHES = (point.BRANCHES ?? 0) + day.totalSales;
    }
  }

  if (source.units.includes("LIVE_CHICKEN")) {
    for (const week of source.liveChickenWeekly ?? []) {
      getPoint(getWeekStart(week.weekStart)).LIVE_CHICKEN = week.totalSales;
    }
  }

  if (source.units.includes("EGG")) {
    for (const week of source.eggWeekly ?? []) {
      getPoint(getWeekStart(week.weekStart)).EGG = week.totalSales;
    }
  }

  return [...points.values()].sort((a, b) => a.period.localeCompare(b.period));
}
