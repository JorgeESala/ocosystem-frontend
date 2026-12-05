import { http } from "@/shared/api/http";
import type { EggQualityBatchRow, WeeklyEggQualityRow } from "./types";

const API_BASE = "/api/v1";

const toDateParam = (value: string): string => {
  if (!value) return value;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const appendCedis = (params: URLSearchParams, cedisIds?: number[]) => {
  (cedisIds ?? []).forEach((id) => params.append("cedisIds", String(id)));
};

export const getWeeklyEggQuality = async (
  startDate: string,
  endDate: string,
  cedisIds?: number[],
): Promise<WeeklyEggQualityRow[]> => {
  const params = new URLSearchParams({
    startDate: toDateParam(startDate),
    endDate: toDateParam(endDate),
  });
  appendCedis(params, cedisIds);
  const { data } = await http.get<WeeklyEggQualityRow[]>(
    `${API_BASE}/egg-quality/by-week?${params.toString()}`,
  );
  return data;
};

export const getEggQualityBatches = async (
  weekStart: string,
  supplierId: number | null,
  cedisIds?: number[],
): Promise<EggQualityBatchRow[]> => {
  const params = new URLSearchParams({ weekStart: toDateParam(weekStart) });
  if (supplierId != null) params.append("supplierId", String(supplierId));
  appendCedis(params, cedisIds);
  const { data } = await http.get<EggQualityBatchRow[]>(
    `${API_BASE}/egg-quality/batches?${params.toString()}`,
  );
  return data;
};

export const downloadEggQualityPdf = async (
  startDate: string,
  endDate: string,
  supplierId: number | null,
  cedisIds?: number[],
): Promise<Blob> => {
  const params = new URLSearchParams({
    startDate: toDateParam(startDate),
    endDate: toDateParam(endDate),
  });
  if (supplierId != null) params.append("supplierId", String(supplierId));
  appendCedis(params, cedisIds);
  const response = await http.get<Blob>(
    `${API_BASE}/egg-quality/by-week/pdf?${params.toString()}`,
    { responseType: "blob" },
  );
  return new Blob([response.data], { type: "application/pdf" });
};

export const downloadEggQualityExcel = async (
  startDate: string,
  endDate: string,
  supplierId: number | null,
  cedisIds?: number[],
): Promise<Blob> => {
  const params = new URLSearchParams({
    startDate: toDateParam(startDate),
    endDate: toDateParam(endDate),
  });
  if (supplierId != null) params.append("supplierId", String(supplierId));
  appendCedis(params, cedisIds);
  const response = await http.get<Blob>(
    `${API_BASE}/egg-quality/by-week/excel?${params.toString()}`,
    { responseType: "blob" },
  );
  return new Blob([response.data], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
};

export const triggerDownload = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};
