import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { eggCashFlowApi } from "./eggCashFlow.api";
import { eggCashFlowKeys } from "./eggCashFlow.keys";
import type {
  ConfirmTripSettlementsRequestDTO,
  CreateAdjustmentRequestDTO,
  CreateCashExpenseRequestDTO,
  CreateCashFlowCutDTO,
  CreateCashFlowSettingsDTO,
  CreateDepositRequestDTO,
  CreateIncomeRequestDTO,
  CreateRemesaPaymentRequestDTO,
  EggCashFlowUnit,
  MoveCashFlowMovementRequestDTO,
  UpdateCashFlowSettingsDTO,
  WeeklyCloseRequestDTO,
} from "../types/eggCashFlow.types";

const STALE_TIME = 30_000;

export const useCashFlowSettings = (unit: EggCashFlowUnit) =>
  useQuery({
    queryKey: eggCashFlowKeys(unit).settings(),
    queryFn: () => eggCashFlowApi.getSettings(),
    staleTime: STALE_TIME,
  });

export const useCashFlowFeedAlerts = (unit: EggCashFlowUnit) =>
  useQuery({
    queryKey: eggCashFlowKeys(unit).feedAlerts(),
    queryFn: () => eggCashFlowApi.getFeedAlerts(),
    staleTime: STALE_TIME,
  });

export const useCollectionAvailability = (
  unit: EggCashFlowUnit,
  date: string,
) =>
  useQuery({
    queryKey: eggCashFlowKeys(unit).collectionAvailability(date),
    queryFn: () => eggCashFlowApi.getCollectionAvailability(date),
    staleTime: STALE_TIME,
  });

export const useCashFlowSummary = (
  unit: EggCashFlowUnit,
  from: string,
  to: string,
) =>
  useQuery({
    queryKey: eggCashFlowKeys(unit).summary(from, to),
    queryFn: () => eggCashFlowApi.getSummary(from, to),
    staleTime: STALE_TIME,
  });

export const useCashFlowMovements = (
  unit: EggCashFlowUnit,
  from: string,
  to: string,
) =>
  useQuery({
    queryKey: eggCashFlowKeys(unit).movements(from, to),
    queryFn: () => eggCashFlowApi.getMovements(from, to),
    staleTime: STALE_TIME,
  });

export const useTripSuggestions = (
  unit: EggCashFlowUnit,
  from: string,
  to: string,
) =>
  useQuery({
    queryKey: eggCashFlowKeys(unit).tripSuggestions(from, to),
    queryFn: () => eggCashFlowApi.getTripSuggestions(from, to),
    staleTime: STALE_TIME,
  });

export const useCollectionSuggestions = (
  unit: EggCashFlowUnit,
  from: string,
  to: string,
) =>
  useQuery({
    queryKey: eggCashFlowKeys(unit).collectionSuggestions(from, to),
    queryFn: () => eggCashFlowApi.getCollectionSuggestions(from, to),
    staleTime: STALE_TIME,
  });

export const useTripSettlements = (
  unit: EggCashFlowUnit,
  from: string,
  to: string,
) =>
  useQuery({
    queryKey: eggCashFlowKeys(unit).tripSettlements(from, to),
    queryFn: () => eggCashFlowApi.getTripSettlements(from, to),
    staleTime: STALE_TIME,
  });

export const useWeeklyClose = (
  unit: EggCashFlowUnit,
  from: string,
  to: string,
  retentionTripId: number | null,
  enabled = true,
) =>
  useQuery({
    queryKey: eggCashFlowKeys(unit).weeklyClose(from, to, retentionTripId),
    queryFn: () => eggCashFlowApi.getWeeklyClose(from, to, retentionTripId),
    staleTime: STALE_TIME,
    enabled,
  });

export const useRemesas = (unit: EggCashFlowUnit) =>
  useQuery({
    queryKey: eggCashFlowKeys(unit).remesas(),
    queryFn: () => eggCashFlowApi.getRemesas(),
    staleTime: STALE_TIME,
  });

export const useAvailableExpenses = (
  unit: EggCashFlowUnit,
  from: string,
  to: string,
) =>
  useQuery({
    queryKey: eggCashFlowKeys(unit).availableExpenses(from, to),
    queryFn: () => eggCashFlowApi.getAvailableExpenses(from, to),
    staleTime: STALE_TIME,
  });

export const useCashFlowCuts = (unit: EggCashFlowUnit) =>
  useQuery({
    queryKey: eggCashFlowKeys(unit).cuts(),
    queryFn: () => eggCashFlowApi.getCuts(),
    staleTime: STALE_TIME,
  });

const useInvalidate = (unit: EggCashFlowUnit) => {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({ queryKey: eggCashFlowKeys(unit).all });
};

export const useCreateCashFlowSettings = (unit: EggCashFlowUnit) => {
  const invalidate = useInvalidate(unit);
  return useMutation({
    mutationFn: (payload: CreateCashFlowSettingsDTO) =>
      eggCashFlowApi.createSettings(payload),
    onSuccess: invalidate,
  });
};

export const useUpdateCashFlowSettings = (unit: EggCashFlowUnit) => {
  const invalidate = useInvalidate(unit);
  return useMutation({
    mutationFn: (payload: UpdateCashFlowSettingsDTO) =>
      eggCashFlowApi.updateSettings(payload),
    onSuccess: invalidate,
  });
};

export const useCreateCashFlowIncome = (unit: EggCashFlowUnit) => {
  const invalidate = useInvalidate(unit);
  return useMutation({
    mutationFn: (payload: CreateIncomeRequestDTO) =>
      eggCashFlowApi.createIncome(payload),
    onSuccess: invalidate,
  });
};

export const useConfirmTripSettlements = (unit: EggCashFlowUnit) => {
  const invalidate = useInvalidate(unit);
  return useMutation({
    mutationFn: (payload: ConfirmTripSettlementsRequestDTO) =>
      eggCashFlowApi.confirmTripSettlements(payload),
    onSuccess: invalidate,
  });
};

export const useConfirmWeeklyClose = (unit: EggCashFlowUnit) => {
  const invalidate = useInvalidate(unit);
  return useMutation({
    mutationFn: (payload: WeeklyCloseRequestDTO) =>
      eggCashFlowApi.confirmWeeklyClose(payload),
    onSuccess: invalidate,
  });
};

export const useCreateCashFlowDeposit = (unit: EggCashFlowUnit) => {
  const invalidate = useInvalidate(unit);
  return useMutation({
    mutationFn: (payload: CreateDepositRequestDTO) =>
      eggCashFlowApi.createDeposit(payload),
    onSuccess: invalidate,
  });
};

export const useCreateCashFlowExpense = (unit: EggCashFlowUnit) => {
  const invalidate = useInvalidate(unit);
  return useMutation({
    mutationFn: (payload: CreateCashExpenseRequestDTO) =>
      eggCashFlowApi.createCashExpense(payload),
    onSuccess: invalidate,
  });
};

export const useCreateCashFlowRemesaPayment = (unit: EggCashFlowUnit) => {
  const invalidate = useInvalidate(unit);
  return useMutation({
    mutationFn: (payload: CreateRemesaPaymentRequestDTO) =>
      eggCashFlowApi.createRemesaPayment(payload),
    onSuccess: invalidate,
  });
};

export const useCreateCashFlowAdjustment = (unit: EggCashFlowUnit) => {
  const invalidate = useInvalidate(unit);
  return useMutation({
    mutationFn: (payload: CreateAdjustmentRequestDTO) =>
      eggCashFlowApi.createAdjustment(payload),
    onSuccess: invalidate,
  });
};

export const useDeleteCashFlowMovement = (unit: EggCashFlowUnit) => {
  const invalidate = useInvalidate(unit);
  return useMutation({
    mutationFn: (id: number) => eggCashFlowApi.deleteMovement(id),
    onSuccess: invalidate,
  });
};

export const useMoveCashFlowMovement = (unit: EggCashFlowUnit) => {
  const invalidate = useInvalidate(unit);
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: MoveCashFlowMovementRequestDTO;
    }) => eggCashFlowApi.moveMovement(id, payload),
    onSuccess: invalidate,
  });
};

export const useCreateCashFlowCut = (unit: EggCashFlowUnit) => {
  const invalidate = useInvalidate(unit);
  return useMutation({
    mutationFn: (payload: CreateCashFlowCutDTO) =>
      eggCashFlowApi.createCut(payload),
    onSuccess: invalidate,
  });
};

export const useDeleteCashFlowCut = (unit: EggCashFlowUnit) => {
  const invalidate = useInvalidate(unit);
  return useMutation({
    mutationFn: (id: number) => eggCashFlowApi.deleteCut(id),
    onSuccess: invalidate,
  });
};

export const useDismissCashFlowFeedAlert = (unit: EggCashFlowUnit) => {
  const invalidate = useInvalidate(unit);
  return useMutation({
    mutationFn: (id: number) => eggCashFlowApi.dismissFeedAlert(id),
    onSuccess: invalidate,
  });
};
