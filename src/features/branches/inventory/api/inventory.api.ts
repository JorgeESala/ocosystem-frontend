import { http } from "@/shared/api/http";
import type {
  InventoryConfigDTO,
  InventoryConfigPayload,
  InventoryCountDTO,
  InventoryCountDetailDTO,
  InventoryCountPayload,
  InventoryCountPreviewDTO,
  InventoryListFilters,
  InventorySummaryRowDTO,
} from "../types";

const sortedIds = (branchIds: number[]) =>
  [...branchIds].sort((a, b) => a - b).join(",");

export const inventoryApi = {
  summary: async (
    branchIds: number[],
    asOf?: string,
  ): Promise<InventorySummaryRowDTO[]> => {
    const { data } = await http.get<InventorySummaryRowDTO[]>(
      "/api/inventory/summary",
      {
        params: {
          scope: "EGG",
          branchIds: sortedIds(branchIds),
          asOf,
        },
      },
    );
    return data;
  },

  list: async (filters: InventoryListFilters): Promise<InventoryCountDTO[]> => {
    const { data } = await http.get<InventoryCountDTO[]>(
      "/api/inventory/counts",
      {
        params: {
          scope: "EGG",
          branchIds: sortedIds(filters.branchIds),
          from: filters.from ?? undefined,
          to: filters.to ?? undefined,
        },
      },
    );
    return data;
  },

  detail: async (id: number): Promise<InventoryCountDetailDTO> => {
    const { data } = await http.get<InventoryCountDetailDTO>(
      `/api/inventory/counts/${id}`,
    );
    return data;
  },

  preview: async (
    branchId: number,
    countDate: string,
  ): Promise<InventoryCountPreviewDTO> => {
    const { data } = await http.get<InventoryCountPreviewDTO>(
      "/api/inventory/counts/preview",
      { params: { scope: "EGG", branchId, countDate } },
    );
    return data;
  },

  create: async (
    payload: InventoryCountPayload,
  ): Promise<InventoryCountDTO> => {
    const { data } = await http.post<InventoryCountDTO>(
      "/api/inventory/counts",
      payload,
    );
    return data;
  },

  update: async (
    id: number,
    payload: InventoryCountPayload,
    reason?: string,
  ): Promise<InventoryCountDTO> => {
    const { data } = await http.put<InventoryCountDTO>(
      `/api/inventory/counts/${id}`,
      payload,
      { params: reason ? { reason } : undefined },
    );
    return data;
  },

  config: async (): Promise<InventoryConfigDTO> => {
    const { data } = await http.get<InventoryConfigDTO>(
      "/api/inventory/config",
      { params: { scope: "EGG" } },
    );
    return data;
  },

  updateConfig: async (
    payload: InventoryConfigPayload,
  ): Promise<InventoryConfigDTO> => {
    const { data } = await http.put<InventoryConfigDTO>(
      "/api/inventory/config",
      payload,
      { params: { scope: "EGG" } },
    );
    return data;
  },
};
