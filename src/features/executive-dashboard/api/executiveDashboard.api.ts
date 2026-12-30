import { http } from "@/shared/api/http";
import type { BranchesDashboardDTO } from "@/features/branches/dashboard/api/branchesDashboard.types";
import type { Branch } from "@/features/branches/branch/types";
import type { ChecklistResponse } from "@/features/branches/checklist/types/checklist.types";
import type {
  CashFlowResponseDTO,
  CashReserveResponseDTO,
} from "@/features/general-cash/types";
import type {
  CedisFinancialSummaryDTO,
  FinancialSummaryDTO,
} from "@/features/branches/accounting/api/financial-summary.api";
import type { UnitCashAccountDTO } from "@/features/general-cash/types.unit";
import type { IncomeStatement } from "@/features/income-statement/types/income-statement.types";
import type {
  BatchResponseDTO,
  WeeklySalesData,
} from "@/features/batch/types.batch";
import type { ExecutiveUnitCode } from "@/features/executive-dashboard/types/executiveDashboard.types";

export interface AccountsPayableAgingDTO {
  accountsPayableId: number;
  debtorId: number;
  creditorId: number;
  balance: number;
  agingBucket: string;
}

const TENANT_CODE: Record<ExecutiveUnitCode, string> = {
  BRANCHES: "branches",
  LIVE_CHICKEN: "live_chicken",
  EGG: "egg",
};

function tenantConfig(unit: ExecutiveUnitCode) {
  return { headers: { "X-Business-Code": TENANT_CODE[unit] } };
}

function appendBranchIds(params: URLSearchParams, branchIds: number[]) {
  branchIds.forEach((branchId) => params.append("branchIds", String(branchId)));
}

export const executiveDashboardApi = {
  getBranches: async (): Promise<Branch[]> => {
    const { data } = await http.get<Branch[]>("/api/branches", {
      ...tenantConfig("BRANCHES"),
    });
    return data;
  },

  getBranchesDashboard: async (
    branchIds: number[],
    start: string,
    end: string,
  ): Promise<BranchesDashboardDTO> => {
    const params = new URLSearchParams();
    appendBranchIds(params, branchIds);
    params.set("start", start);
    params.set("end", end);
    const { data } = await http.get<BranchesDashboardDTO>(
      `/api/reports/branches/dashboard?${params.toString()}`,
      tenantConfig("BRANCHES"),
    );
    return data;
  },

  getBranchesCash: async (): Promise<CashReserveResponseDTO[]> => {
    const { data } = await http.get<CashReserveResponseDTO[]>(
      "/api/v1/branches/general-cash",
      tenantConfig("BRANCHES"),
    );
    return data;
  },

  getBranchesCashFlow: async (
    start: string,
    end: string,
  ): Promise<CashFlowResponseDTO> => {
    const params = new URLSearchParams({ start, end, frequency: "daily" });
    const { data } = await http.get<CashFlowResponseDTO>(
      `/api/v1/branches/general-cash/flow/global?${params.toString()}`,
      tenantConfig("BRANCHES"),
    );
    return data;
  },

  getBranchesFinancialSummary: async (
    branchIds: number[],
    from: string,
    to: string,
  ): Promise<FinancialSummaryDTO[]> => {
    const params = new URLSearchParams({ from, to });
    appendBranchIds(params, branchIds);
    const { data } = await http.get<FinancialSummaryDTO[]>(
      `/api/read/accounts-payable/financial-summary?${params.toString()}`,
      tenantConfig("BRANCHES"),
    );
    return data;
  },

  getDailyChecklist: async (
    date: string,
    branchIds: number[],
  ): Promise<ChecklistResponse> => {
    const params = new URLSearchParams({ date });
    appendBranchIds(params, branchIds);
    const { data } = await http.get<ChecklistResponse>(
      `/api/v1/branches/checklist?${params.toString()}`,
      tenantConfig("BRANCHES"),
    );
    return data;
  },

  getIncomeStatement: async (
    unit: "LIVE_CHICKEN" | "EGG",
    start: string,
    end: string,
  ): Promise<IncomeStatement> => {
    const params = new URLSearchParams({ start, end });
    const { data } = await http.get<IncomeStatement>(
      `/api/v1/reports/income-statement?${params.toString()}`,
      tenantConfig(unit),
    );
    return data;
  },

  getUnitCash: async (
    unit: "LIVE_CHICKEN" | "EGG",
  ): Promise<UnitCashAccountDTO | null> => {
    const response = await http.get<UnitCashAccountDTO>(
      "/api/v1/general-cash",
      tenantConfig(unit),
    );
    return response.status === 204 ? null : response.data;
  },

  getCedisFinancialSummary: async (
    unit: "LIVE_CHICKEN" | "EGG",
    entityType: "CEDIS" | "EGGCEDIS",
    from: string,
    to: string,
  ): Promise<CedisFinancialSummaryDTO[]> => {
    const params = new URLSearchParams({ entityType, from, to });
    const { data } = await http.get<CedisFinancialSummaryDTO[]>(
      `/api/read/accounts-payable/cedis-financial-summary?${params.toString()}`,
      tenantConfig(unit),
    );
    return data;
  },

  getPayablesAging: async (
    unit: ExecutiveUnitCode,
  ): Promise<AccountsPayableAgingDTO[]> => {
    const { data } = await http.get<AccountsPayableAgingDTO[]>(
      "/api/read/accounts-payable/aging",
      tenantConfig(unit),
    );
    return data;
  },

  getWeeklySales: async (
    unit: "LIVE_CHICKEN" | "EGG",
    start: string,
    end: string,
  ): Promise<WeeklySalesData[]> => {
    const params = new URLSearchParams({
      startDate: start,
      endDate: end,
      fixedWeeks: "true",
    });
    const { data } = await http.get<WeeklySalesData[]>(
      `/api/v1/batches/weekly-sales?${params.toString()}`,
      tenantConfig(unit),
    );
    return data;
  },

  getBatches: async (
    unit: "LIVE_CHICKEN" | "EGG",
  ): Promise<BatchResponseDTO[]> => {
    const { data } = await http.get<BatchResponseDTO[]>(
      "/api/v1/batches",
      tenantConfig(unit),
    );
    return data;
  },
};
