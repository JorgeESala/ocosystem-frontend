import { useMemo } from "react";
import { useQueries } from "@tanstack/react-query";
import type { BranchesDashboardDTO } from "@/features/branches/dashboard/api/branchesDashboard.types";
import type { ChecklistResponse } from "@/features/branches/checklist/types/checklist.types";
import type { IncomeStatement } from "@/features/income-statement/types/income-statement.types";
import type { AccountsPayableAgingDTO } from "@/features/executive-dashboard/api/executiveDashboard.api";
import { executiveDashboardKeys } from "@/features/executive-dashboard/api/executiveDashboard.keys";
import { executiveDashboardApi as api } from "@/features/executive-dashboard/api/executiveDashboard.api";
import { buildExecutiveAlerts } from "@/features/executive-dashboard/utils/alerts";
import { buildTrendData } from "@/features/executive-dashboard/utils/trends";
import { sumAvailable } from "@/features/executive-dashboard/utils/aggregation";
import type {
  ExecutiveAllowedBusinesses,
  ExecutiveDashboardView,
  ExecutiveHealth,
  ExecutiveUnitCode,
  ExecutiveUnitView,
  PeriodRange,
} from "@/features/executive-dashboard/types/executiveDashboard.types";

interface UnitConfig {
  code: ExecutiveUnitCode;
  name: string;
  slug: string;
}

interface OptionalResult<T> {
  value: T | null;
  failed: boolean;
}

interface ExecutiveUnitQueryData
  extends Omit<ExecutiveUnitView, "retry" | "health"> {
  health: ExecutiveHealth;
  missingPosBranches: string[];
  branchesDaily: BranchesDashboardDTO["daily"];
  weeklySales: Awaited<ReturnType<typeof api.getWeeklySales>>;
}

const UNIT_CONFIGS: UnitConfig[] = [
  { code: "BRANCHES", name: "Sucursales", slug: "sucursales" },
  { code: "LIVE_CHICKEN", name: "Pollo vivo", slug: "pollo-vivo" },
  { code: "EGG", name: "Huevo", slug: "huevo" },
];

const EMPTY_QUERY_DATA = (
  config: UnitConfig,
  health: ExecutiveHealth,
  errorMessage: string | null = null,
): ExecutiveUnitQueryData => ({
  code: config.code,
  name: config.name,
  slug: config.slug,
  sales: null,
  previousSales: null,
  chickenSales: null,
  cost: null,
  expenses: null,
  profit: null,
  cashBalance: null,
  cashFlow: null,
  receivable: null,
  pendingReceipt: null,
  payable: null,
  inventoryValue: null,
  coverageLabel:
    health === "loading" ? "Cargando información" : "Información no disponible",
  coveragePct: null,
  health,
  errorMessage,
  bridge: null,
  mermaLossQuantity: null,
  inventoryQuantity: null,
  agedPayableBalance: null,
  agedPayableCount: null,
  missingPosBranches: [],
  branchesDaily: [],
  weeklySales: [],
});

async function optional<T>(
  request: () => Promise<T>,
): Promise<OptionalResult<T>> {
  try {
    return { value: await request(), failed: false };
  } catch {
    return { value: null, failed: true };
  }
}

function sumNumbers(values: Array<number | null | undefined>): number | null {
  return sumAvailable(values).value;
}

function numberValue(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function getAgedPayables(
  rows: AccountsPayableAgingDTO[] | null,
  failed: boolean,
): { balance: number | null; count: number | null } {
  if (failed || rows === null) return { balance: null, count: null };

  const agedRows = rows.filter((row) =>
    ["31-60", "61-90", "90+"].includes(row.agingBucket),
  );
  return {
    balance:
      agedRows.length === 0
        ? 0
        : sumNumbers(agedRows.map((row) => numberValue(row.balance))),
    count: agedRows.length,
  };
}

function getMissingPosBranches(checklist: ChecklistResponse | null): string[] {
  if (!checklist) return [];

  return checklist.branches
    .filter((branch) =>
      branch.tasks.some(
        (task) =>
          task.taskId === "UPLOAD_SALES_REPORT" && task.status === "EMPTY",
      ),
    )
    .map((branch) => branch.branchName);
}

function getExpectedDays(start: string, end: string): number {
  const startTime = Date.parse(`${start}T00:00:00Z`);
  const endTime = Date.parse(`${end}T00:00:00Z`);
  if (!Number.isFinite(startTime) || !Number.isFinite(endTime)) return 0;
  return Math.max(0, Math.floor((endTime - startTime) / 86_400_000) + 1);
}

function formatCoverage(value: number | null): string {
  return value === null
    ? "cobertura sin datos"
    : `${value.toFixed(0)}% de días`;
}

function getProductCoverageLabel(
  cashAvailable: boolean,
  financialSummaryAvailable: boolean,
  previousPeriodAvailable: boolean,
  trendAvailable: boolean,
  agingAvailable: boolean,
  inventoryAvailable: boolean,
): string {
  const missing = [
    !cashAvailable ? "caja" : null,
    !financialSummaryAvailable ? "cartera CEDIS" : null,
    !previousPeriodAvailable ? "comparativo" : null,
    !trendAvailable ? "tendencia" : null,
    !agingAvailable ? "antigüedad de cuentas" : null,
    !inventoryAvailable ? "inventario" : null,
  ].filter((item): item is string => item !== null);

  return missing.length === 0
    ? "Estado de resultados disponible"
    : `Estado de resultados disponible · falta ${missing.join(", ")}`;
}

async function loadBranchesData(
  config: UnitConfig,
  period: PeriodRange,
): Promise<ExecutiveUnitQueryData> {
  let branches: Awaited<ReturnType<typeof api.getBranches>>;
  try {
    branches = await api.getBranches();
  } catch {
    return EMPTY_QUERY_DATA(
      config,
      "error",
      "No se pudieron cargar las sucursales.",
    );
  }

  if (branches.length === 0) {
    return EMPTY_QUERY_DATA(
      config,
      "unavailable",
      "No hay sucursales disponibles para este usuario.",
    );
  }

  let dashboard: BranchesDashboardDTO;
  try {
    dashboard = await api.getBranchesDashboard(
      branches.map((branch) => branch.id),
      period.start,
      period.end,
    );
  } catch {
    return EMPTY_QUERY_DATA(
      config,
      "error",
      "No se pudo cargar la información de Sucursales.",
    );
  }

  const branchIds = dashboard.branches.map((branch) => branch.branchId);
  if (branchIds.length === 0) {
    return EMPTY_QUERY_DATA(
      config,
      "unavailable",
      "No hay sucursales activas para mostrar.",
    );
  }

  const [
    cashResult,
    flowResult,
    financialResult,
    checklistResult,
    agingResult,
  ] = await Promise.all([
    optional(() => api.getBranchesCash()),
    optional(() => api.getBranchesCashFlow(period.start, period.end)),
    optional(() =>
      api.getBranchesFinancialSummary(branchIds, period.start, period.end),
    ),
    optional(() => api.getDailyChecklist(period.end, branchIds)),
    optional(() => api.getPayablesAging("BRANCHES")),
  ]);

  const branchIdSet = new Set(branchIds);
  const cashBalance =
    cashResult.value && cashResult.value.length > 0
      ? sumNumbers(
          cashResult.value
            .filter((cash) => branchIdSet.has(cash.branchId))
            .map((cash) => numberValue(cash.currentBalance)),
        )
      : null;
  const financialRows = financialResult.value;
  const financialSummaryAvailable =
    financialRows !== null && financialRows.length > 0;
  const pendingReceipt = financialSummaryAvailable
    ? sumNumbers(financialRows.map((row) => numberValue(row.pendingAmount)))
    : null;
  const payable = financialSummaryAvailable
    ? sumNumbers(financialRows.map((row) => numberValue(row.debt)))
    : null;
  const inventoryValue = financialSummaryAvailable
    ? sumNumbers(financialRows.map((row) => numberValue(row.inventoryValue)))
    : null;
  const summary = dashboard.summary;
  const expenses =
    summary.chickenSales - summary.chickenCosts - summary.chickenProfit;
  const expectedDays = getExpectedDays(period.start, period.end);
  const coveragePct =
    dashboard.coverage.totalBranches > 0 && expectedDays > 0
      ? (dashboard.branches.reduce(
          (total, branch) =>
            total + Math.min(expectedDays, Math.max(0, branch.posDays)),
          0,
        ) /
          (dashboard.coverage.totalBranches * expectedDays)) *
        100
      : null;
  const missingPosBranches = getMissingPosBranches(checklistResult.value);
  const agedPayables = getAgedPayables(agingResult.value, agingResult.failed);
  const cashFlow = flowResult.value?.summary.totalNeto ?? null;
  const missingDetails = [
    cashBalance === null ? "caja no disponible" : null,
    cashFlow === null ? "flujo no disponible" : null,
    !financialSummaryAvailable ? "cartera e inventario no disponibles" : null,
    checklistResult.failed || checklistResult.value === null
      ? "checklist no disponible"
      : null,
    agingResult.failed || agingResult.value === null
      ? "antigüedad de cuentas no disponible"
      : null,
    missingPosBranches.length > 0
      ? `${missingPosBranches.length} reporte${missingPosBranches.length === 1 ? "" : "s"} POS faltante${missingPosBranches.length === 1 ? "" : "s"}`
      : null,
  ].filter((item): item is string => item !== null);
  const partial =
    cashResult.failed ||
    flowResult.failed ||
    financialResult.failed ||
    checklistResult.failed ||
    agingResult.failed ||
    cashBalance === null ||
    cashFlow === null ||
    checklistResult.value === null ||
    agingResult.value === null ||
    !financialSummaryAvailable ||
    missingPosBranches.length > 0 ||
    (coveragePct !== null && coveragePct < 100);

  return {
    ...EMPTY_QUERY_DATA(config, partial ? "partial" : "healthy"),
    sales: summary.totalSales,
    previousSales: summary.previousTotalSales,
    chickenSales: summary.chickenSales,
    cost: summary.chickenCosts,
    expenses,
    profit: summary.chickenProfit,
    cashBalance,
    cashFlow,
    receivable: null,
    pendingReceipt,
    payable,
    inventoryValue,
    coverageLabel: [
      `${dashboard.coverage.branchesWithPosReport} de ${dashboard.coverage.totalBranches} sucursales con reporte POS · ${formatCoverage(coveragePct)}`,
      ...missingDetails,
    ].join(" · "),
    coveragePct,
    errorMessage: null,
    mermaLossQuantity: summary.mermaLossQuantity,
    agedPayableBalance: agedPayables.balance,
    agedPayableCount: agedPayables.count,
    missingPosBranches,
    branchesDaily: dashboard.daily,
  };
}

function getProductInventoryQuantity(
  unit: "LIVE_CHICKEN" | "EGG",
  batches: Awaited<ReturnType<typeof api.getBatches>> | null,
): number | null {
  if (!batches) return null;

  const values = batches
    .filter((batch) => batch.type === unit)
    .map((batch) =>
      unit === "EGG"
        ? numberValue(batch.remainingPieces)
        : numberValue(batch.remainingQuantity),
    );
  return values.length === 0 ? 0 : sumNumbers(values);
}

async function loadProductData(
  config: UnitConfig,
  period: PeriodRange,
): Promise<ExecutiveUnitQueryData> {
  const unit = config.code as "LIVE_CHICKEN" | "EGG";
  const entityType = unit === "EGG" ? "EGGCEDIS" : "CEDIS";
  const [
    currentResult,
    previousResult,
    cashResult,
    financialResult,
    agingResult,
    weeklyResult,
    batchesResult,
  ] = await Promise.all([
    optional(() => api.getIncomeStatement(unit, period.start, period.end)),
    optional(() =>
      api.getIncomeStatement(unit, period.previousStart, period.previousEnd),
    ),
    optional(() => api.getUnitCash(unit)),
    optional(() =>
      api.getCedisFinancialSummary(unit, entityType, period.start, period.end),
    ),
    optional(() => api.getPayablesAging(unit)),
    optional(() => api.getWeeklySales(unit, period.start, period.end)),
    optional(() => api.getBatches(unit)),
  ]);

  const current = currentResult.value as IncomeStatement | null;
  const previous = previousResult.value as IncomeStatement | null;
  const financialRows = financialResult.value;
  const financialSummaryAvailable =
    financialRows !== null && financialRows.length > 0;
  const receivable = financialSummaryAvailable
    ? sumNumbers(financialRows.map((row) => numberValue(row.receivable)))
    : null;
  const payable = financialSummaryAvailable
    ? sumNumbers(financialRows.map((row) => numberValue(row.debt)))
    : null;
  const inventoryValue = financialSummaryAvailable
    ? sumNumbers(financialRows.map((row) => numberValue(row.inventoryValue)))
    : null;
  const agedPayables = getAgedPayables(agingResult.value, agingResult.failed);
  const cashBalance = cashResult.value?.currentBalance ?? null;
  const cashFlow = current?.efectivo?.neto ?? null;
  const inventoryQuantity = getProductInventoryQuantity(
    unit,
    batchesResult.value,
  );
  const agingAvailable = agingResult.value !== null && !agingResult.failed;
  const inventoryAvailable = inventoryQuantity !== null;
  const previousPeriodAvailable = previous !== null;
  const trendAvailable = weeklyResult.value !== null;
  const missingRequired = current === null;
  const partial =
    missingRequired ||
    !previousPeriodAvailable ||
    cashResult.failed ||
    cashBalance === null ||
    financialResult.failed ||
    !financialSummaryAvailable ||
    !agingAvailable ||
    weeklyResult.failed ||
    !inventoryAvailable ||
    cashFlow === null;

  if (missingRequired) {
    return {
      ...EMPTY_QUERY_DATA(
        config,
        "error",
        `No se pudo cargar la información de ${config.name}.`,
      ),
      cashBalance,
      receivable,
      payable,
      inventoryValue,
      cashFlow,
      agedPayableBalance: agedPayables.balance,
      agedPayableCount: agedPayables.count,
    };
  }

  return {
    ...EMPTY_QUERY_DATA(config, partial ? "partial" : "healthy"),
    sales: current.ingresos.ventasNetas,
    previousSales: previous?.ingresos.ventasNetas ?? null,
    cost: current.costoVentas.total,
    expenses: current.gastosOperacion.total,
    profit: current.utilidadNeta,
    cashBalance,
    cashFlow,
    receivable,
    pendingReceipt: null,
    payable,
    inventoryValue,
    coverageLabel: getProductCoverageLabel(
      cashBalance !== null,
      financialSummaryAvailable,
      previousPeriodAvailable,
      trendAvailable,
      agingAvailable,
      inventoryAvailable,
    ),
    coveragePct: null,
    errorMessage: null,
    bridge: current.puente,
    inventoryQuantity,
    agedPayableBalance: agedPayables.balance,
    agedPayableCount: agedPayables.count,
    weeklySales: weeklyResult.value ?? [],
  };
}

async function loadUnitData(
  config: UnitConfig,
  period: PeriodRange,
): Promise<ExecutiveUnitQueryData> {
  if (config.code === "BRANCHES") {
    return loadBranchesData(config, period);
  }
  return loadProductData(config, period);
}

function getUnitDataForQuery(
  config: UnitConfig,
  queryData: ExecutiveUnitQueryData | undefined,
  isPending: boolean,
  isError: boolean,
  retry: () => void,
): ExecutiveUnitQueryData & Pick<ExecutiveUnitView, "retry"> {
  const data =
    queryData ??
    EMPTY_QUERY_DATA(
      config,
      isPending ? "loading" : isError ? "error" : "unavailable",
      isError ? `No se pudo cargar la información de ${config.name}.` : null,
    );
  return { ...data, retry };
}

export function useExecutiveDashboardData(
  allowedBusinesses: ExecutiveAllowedBusinesses,
  period: PeriodRange,
): ExecutiveDashboardView {
  const units = useMemo(
    () =>
      UNIT_CONFIGS.filter((config) => allowedBusinesses.includes(config.code)),
    [allowedBusinesses],
  );
  const queryResults = useQueries({
    queries: units.map((config) => ({
      queryKey: executiveDashboardKeys.unit(
        config.code,
        period.start,
        period.end,
        `${period.previousStart}:${period.previousEnd}`,
      ),
      queryFn: () => loadUnitData(config, period),
      staleTime: 60_000,
    })),
  });

  const unitViews = units.map((config, index) => {
    const query = queryResults[index];
    return getUnitDataForQuery(
      config,
      query.data,
      query.isPending,
      query.isError,
      () => void query.refetch(),
    );
  });

  const trend = buildTrendData({
    units: units.map((unit) => unit.code),
    branchesDaily: unitViews.find((unit) => unit.code === "BRANCHES")
      ?.branchesDaily,
    liveChickenWeekly: unitViews.find((unit) => unit.code === "LIVE_CHICKEN")
      ?.weeklySales,
    eggWeekly: unitViews.find((unit) => unit.code === "EGG")?.weeklySales,
  });
  const alerts = buildExecutiveAlerts(
    unitViews.map((unit) => ({
      unit: unit.code,
      unitName: unit.name,
      missingPosBranches:
        unit.code === "BRANCHES" ? unit.missingPosBranches : undefined,
      cashDifferenceAvailable: unit.bridge?.cuadreDisponible,
      cashDifference: unit.bridge?.cuadreDiferencia,
      agedPayableBalance: unit.agedPayableBalance,
      agedPayableCount: unit.agedPayableCount,
      receivableIncrease: unit.bridge?.variacionCartera,
      cashFlow: unit.cashFlow,
    })),
  );

  return {
    units: unitViews,
    alerts,
    trend,
    isFetching: queryResults.some((query) => query.isFetching),
    refetchAll: () => {
      queryResults.forEach((query) => {
        void query.refetch();
      });
    },
  };
}
