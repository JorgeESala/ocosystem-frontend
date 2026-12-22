export type Role = "USER" | "ADMIN" | "MANAGER";

export const PERMISSIONS = {
  BRANCH_REPORTS_OVERVIEW_KPIS: "branches.reports.overview.kpis",
  BRANCH_REPORTS_OVERVIEW_TREND_CHART: "branches.reports.overview.trendChart",
  BRANCH_REPORTS_OVERVIEW_TOP_PRODUCTS: "branches.reports.overview.topProducts",
  BRANCH_REPORTS_RANKING: "branches.reports.ranking",
  BRANCH_REPORTS_PRODUCT_ANALYTICS: "branches.reports.productAnalytics",
  BRANCH_REPORTS_CATEGORY_MIX: "branches.reports.categoryMix",
  BRANCH_REPORTS_WEEKDAY_TICKETS: "branches.reports.weekdayTickets",
  BRANCH_REPORTS_EXPORT: "branches.reports.export",
  BRANCH_REPORTS_EXPORT_FULL: "branches.reports.export.full",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

const RESTRICTED_BRANCH_REPORT_PERMISSIONS: Permission[] = [
  PERMISSIONS.BRANCH_REPORTS_RANKING,
  PERMISSIONS.BRANCH_REPORTS_PRODUCT_ANALYTICS,
  PERMISSIONS.BRANCH_REPORTS_CATEGORY_MIX,
  PERMISSIONS.BRANCH_REPORTS_WEEKDAY_TICKETS,
  PERMISSIONS.BRANCH_REPORTS_EXPORT,
];

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  ADMIN: [
    PERMISSIONS.BRANCH_REPORTS_OVERVIEW_KPIS,
    PERMISSIONS.BRANCH_REPORTS_OVERVIEW_TREND_CHART,
    PERMISSIONS.BRANCH_REPORTS_OVERVIEW_TOP_PRODUCTS,
    PERMISSIONS.BRANCH_REPORTS_RANKING,
    PERMISSIONS.BRANCH_REPORTS_PRODUCT_ANALYTICS,
    PERMISSIONS.BRANCH_REPORTS_CATEGORY_MIX,
    PERMISSIONS.BRANCH_REPORTS_WEEKDAY_TICKETS,
    PERMISSIONS.BRANCH_REPORTS_EXPORT,
    PERMISSIONS.BRANCH_REPORTS_EXPORT_FULL,
  ],
  MANAGER: [...RESTRICTED_BRANCH_REPORT_PERMISSIONS],
  USER: [...RESTRICTED_BRANCH_REPORT_PERMISSIONS],
};

export const hasPermission = (
  role: string | null | undefined,
  permission: Permission,
): boolean => {
  if (!role || !Object.prototype.hasOwnProperty.call(ROLE_PERMISSIONS, role)) {
    return false;
  }
  return ROLE_PERMISSIONS[role as Role].includes(permission);
};
