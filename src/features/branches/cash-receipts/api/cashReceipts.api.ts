import { http } from "@/shared/api/http";
import type {
  CashReceipt,
  CashReceiptListFilters,
  CashReceiptPreview,
  CashReceiptSalesCheck,
  CashReceiptSettings,
  CreateCashReceiptRequest,
  PendingCashReceipts,
  ReceivedMoneyReport,
  UpdateCashReceiptSettingsRequest,
} from "../types";

const API = "/api/v1/branches/cash-receipts";

const appendMany = (params: URLSearchParams, key: string, values: number[]) => {
  values.forEach((value) => params.append(key, String(value)));
};

export const cashReceiptsApi = {
  pending: async (
    branchIds: number[],
    asOf?: string,
    expectedFrom?: string,
    expectedTo?: string,
  ): Promise<PendingCashReceipts> => {
    const params = new URLSearchParams();
    appendMany(params, "branchIds", branchIds);
    if (asOf) params.set("asOf", asOf);
    if (expectedFrom) params.set("expectedFrom", expectedFrom);
    if (expectedTo) params.set("expectedTo", expectedTo);
    const { data } = await http.get<PendingCashReceipts>(
      `${API}/pending?${params.toString()}`,
    );
    return data;
  },

  receivedMoneyReport: async (
    branchIds: number[],
    from: string,
    to: string,
    excludeChicken: boolean,
  ): Promise<ReceivedMoneyReport> => {
    const params = new URLSearchParams();
    appendMany(params, "branchIds", branchIds);
    params.set("from", from);
    params.set("to", to);
    params.set("excludeChicken", String(excludeChicken));
    const { data } = await http.get<ReceivedMoneyReport>(
      `${API}/received-report?${params.toString()}`,
    );
    return data;
  },

  preview: async (
    branchId: number,
    periodStart: string,
    periodEnd: string,
  ): Promise<CashReceiptPreview> => {
    const params = new URLSearchParams({
      branchId: String(branchId),
      periodStart,
      periodEnd,
    });
    const { data } = await http.get<CashReceiptPreview>(
      `${API}/preview?${params.toString()}`,
    );
    return data;
  },

  create: async (payload: CreateCashReceiptRequest): Promise<CashReceipt> => {
    const { data } = await http.post<CashReceipt>(API, payload);
    return data;
  },

  salesCheck: async (
    branchId: number,
    date: string,
  ): Promise<CashReceiptSalesCheck> => {
    const params = new URLSearchParams({
      branchId: String(branchId),
      date,
    });
    const { data } = await http.get<CashReceiptSalesCheck>(
      `${API}/sales-check?${params.toString()}`,
    );
    return data;
  },

  list: async (filters: CashReceiptListFilters): Promise<CashReceipt[]> => {
    const params = new URLSearchParams();
    appendMany(params, "branchIds", filters.branchIds);
    if (filters.from) params.set("from", filters.from);
    if (filters.to) params.set("to", filters.to);
    if (filters.status) params.set("status", filters.status);
    const { data } = await http.get<CashReceipt[]>(
      `${API}?${params.toString()}`,
    );
    return data;
  },

  detail: async (id: number): Promise<CashReceipt> => {
    const { data } = await http.get<CashReceipt>(`${API}/${id}`);
    return data;
  },

  void: async (id: number, reason: string): Promise<CashReceipt> => {
    const { data } = await http.post<CashReceipt>(`${API}/${id}/void`, {
      reason,
    });
    return data;
  },

  settings: async (branchIds: number[] = []): Promise<CashReceiptSettings[]> => {
    const params = new URLSearchParams();
    appendMany(params, "branchIds", branchIds);
    const suffix = params.toString() ? `?${params.toString()}` : "";
    const { data } = await http.get<CashReceiptSettings[]>(
      `${API}/settings${suffix}`,
    );
    return data;
  },

  updateSettings: async (
    branchId: number,
    payload: UpdateCashReceiptSettingsRequest,
  ): Promise<CashReceiptSettings> => {
    const { data } = await http.put<CashReceiptSettings>(
      `${API}/settings/${branchId}`,
      payload,
    );
    return data;
  },
};
