import { http } from "@/shared/api/http";
import type { GrossProfitReport, ProfitReport } from "../types";

const API_BASE = "/api/v1";

export const getProfitReport = async (
  start: string,
  end: string,
): Promise<ProfitReport> => {
  const params = new URLSearchParams({ start, end });
  const { data } = await http.get<ProfitReport>(
    `${API_BASE}/reports/profit?${params}`,
  );
  return data;
};

export const downloadProfitReportPdf = async (
  start: string,
  end: string,
): Promise<Blob> => {
  const params = new URLSearchParams({ start, end });
  const response = await http.get<Blob>(
    `${API_BASE}/reports/profit/pdf?${params}`,
    { responseType: "blob" },
  );
  return new Blob([response.data], { type: "application/pdf" });
};

export const getGrossProfitReport = async (
  start: string,
  end: string,
): Promise<GrossProfitReport> => {
  const params = new URLSearchParams({ start, end });
  const { data } = await http.get<GrossProfitReport>(
    `${API_BASE}/reports/gross-profit?${params}`,
  );
  return data;
};

export const downloadGrossProfitReportPdf = async (
  start: string,
  end: string,
): Promise<Blob> => {
  const params = new URLSearchParams({ start, end });
  const response = await http.get<Blob>(
    `${API_BASE}/reports/gross-profit/pdf?${params}`,
    { responseType: "blob" },
  );
  return new Blob([response.data], { type: "application/pdf" });
};
