import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notificationKeys } from "@/features/notification/api/notification.keys";
import { inventoryApi } from "./inventory.api";
import { inventoryKeys } from "./inventory.keys";
import type {
  InventoryConfigPayload,
  InventoryCountPayload,
  InventoryListFilters,
} from "../types";

export const useInventorySummary = (branchIds: number[], asOf: string) =>
  useQuery({
    queryKey: inventoryKeys.summary(branchIds, asOf),
    queryFn: () => inventoryApi.summary(branchIds, asOf),
    enabled: branchIds.length > 0,
  });

export const useInventoryCounts = (filters: InventoryListFilters | null) =>
  useQuery({
    queryKey: filters
      ? inventoryKeys.list(filters)
      : ([...inventoryKeys.all, "list", "disabled"] as const),
    queryFn: () => inventoryApi.list(filters!),
    enabled: Boolean(filters && filters.branchIds.length > 0),
  });

export const useInventoryCountDetail = (id: number | null) =>
  useQuery({
    queryKey:
      id !== null
        ? inventoryKeys.detail(id)
        : ([...inventoryKeys.all, "detail", "disabled"] as const),
    queryFn: () => inventoryApi.detail(id!),
    enabled: id !== null,
  });

export const useInventoryPreview = (
  branchId: number | null,
  countDate: string | null,
) =>
  useQuery({
    queryKey:
      branchId !== null && countDate
        ? inventoryKeys.preview(branchId, countDate)
        : ([...inventoryKeys.all, "preview", "disabled"] as const),
    queryFn: () => inventoryApi.preview(branchId!, countDate!),
    enabled: branchId !== null && Boolean(countDate),
  });

export const useInventoryConfig = () =>
  useQuery({
    queryKey: inventoryKeys.config(),
    queryFn: inventoryApi.config,
  });

const invalidateInventory = (
  queryClient: ReturnType<typeof useQueryClient>,
) => {
  queryClient.invalidateQueries({ queryKey: inventoryKeys.all });
  queryClient.invalidateQueries({ queryKey: notificationKeys.all });
};

export const useCreateInventoryCount = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: InventoryCountPayload) =>
      inventoryApi.create(payload),
    onSuccess: () => invalidateInventory(queryClient),
  });
};

export const useUpdateInventoryCount = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
      reason,
    }: {
      id: number;
      payload: InventoryCountPayload;
      reason?: string;
    }) => inventoryApi.update(id, payload, reason),
    onSuccess: () => invalidateInventory(queryClient),
  });
};

export const useUpdateInventoryConfig = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: InventoryConfigPayload) =>
      inventoryApi.updateConfig(payload),
    onSuccess: () => invalidateInventory(queryClient),
  });
};
