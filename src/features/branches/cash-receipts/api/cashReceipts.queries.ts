import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { salesKeys } from "@/features/batch/branch/api/sales.keys";
import { cashReceiptsApi } from "./cashReceipts.api";
import { cashReceiptKeys } from "./cashReceipts.keys";
import type {
  CashReceiptListFilters,
  CreateCashReceiptRequest,
  UpdateCashReceiptSettingsRequest,
} from "../types";

export const usePendingCashReceipts = (
  branchIds: number[],
  asOf?: string,
  expectedFrom?: string,
  expectedTo?: string,
) =>
  useQuery({
    queryKey: cashReceiptKeys.pending(
      branchIds,
      asOf,
      expectedFrom,
      expectedTo,
    ),
    queryFn: () =>
      cashReceiptsApi.pending(branchIds, asOf, expectedFrom, expectedTo),
    enabled: branchIds.length > 0,
    placeholderData: keepPreviousData,
  });

export const useReceivedMoneyReport = (
  branchIds: number[],
  from: string,
  to: string,
  excludeChicken: boolean,
) =>
  useQuery({
    queryKey: cashReceiptKeys.receivedReport(
      branchIds,
      from,
      to,
      excludeChicken,
    ),
    queryFn: () =>
      cashReceiptsApi.receivedMoneyReport(
        branchIds,
        from,
        to,
        excludeChicken,
      ),
    enabled: branchIds.length > 0 && from !== "" && to !== "",
  });

export const useCashReceiptPreview = (
  branchId: number | null,
  periodStart: string | null,
  periodEnd: string | null,
) =>
  useQuery({
    queryKey: cashReceiptKeys.preview(
      branchId ?? 0,
      periodStart ?? "",
      periodEnd ?? "",
    ),
    queryFn: () =>
      cashReceiptsApi.preview(branchId!, periodStart!, periodEnd!),
    enabled:
      branchId != null &&
      periodStart != null &&
      periodEnd != null &&
      periodStart <= periodEnd,
  });

export const useCashReceiptsList = (
  filters: CashReceiptListFilters,
  enabled = true,
) =>
  useQuery({
    queryKey: cashReceiptKeys.list(
      filters.branchIds,
      filters.from,
      filters.to,
      filters.status ?? "",
    ),
    queryFn: () => cashReceiptsApi.list(filters),
    enabled,
  });

export const useCashReceiptDetail = (id: number | null) =>
  useQuery({
    queryKey: cashReceiptKeys.detail(id ?? 0),
    queryFn: () => cashReceiptsApi.detail(id!),
    enabled: id != null,
  });

export const useCashReceiptSettings = (branchIds: number[] = []) =>
  useQuery({
    queryKey: cashReceiptKeys.settings(branchIds),
    queryFn: () => cashReceiptsApi.settings(branchIds),
  });

export const useCreateCashReceipt = () => {
  const queryClient = useQueryClient();
  const { slug } = useParams<{ slug: string }>();

  return useMutation({
    mutationFn: (payload: CreateCashReceiptRequest) =>
      cashReceiptsApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cashReceiptKeys.all });
      queryClient.invalidateQueries({ queryKey: salesKeys.lists(slug) });
    },
  });
};

export const useVoidCashReceipt = () => {
  const queryClient = useQueryClient();
  const { slug } = useParams<{ slug: string }>();

  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) =>
      cashReceiptsApi.void(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cashReceiptKeys.all });
      queryClient.invalidateQueries({ queryKey: salesKeys.lists(slug) });
    },
  });
};

export const useUpdateCashReceiptSettings = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      branchId,
      payload,
    }: {
      branchId: number;
      payload: UpdateCashReceiptSettingsRequest;
    }) => cashReceiptsApi.updateSettings(branchId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cashReceiptKeys.all });
    },
  });
};
