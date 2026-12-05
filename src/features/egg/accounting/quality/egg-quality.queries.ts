import { useQuery } from "@tanstack/react-query";
import { getEggQualityBatches, getWeeklyEggQuality } from "./egg-quality.api";
import { eggQualityKeys } from "./egg-quality.keys";
import type { EggQualityBatchRow, WeeklyEggQualityRow } from "./types";

export const useWeeklyEggQuality = (
  startDate: string,
  endDate: string,
  cedisIds: number[],
) =>
  useQuery<WeeklyEggQualityRow[]>({
    queryKey: eggQualityKeys.weekly(startDate, endDate, cedisIds),
    queryFn: () => getWeeklyEggQuality(startDate, endDate, cedisIds),
    placeholderData: (previousData) => previousData,
  });

export const useEggQualityBatches = (
  weekStart: string | null,
  supplierId: number | null,
  cedisIds: number[],
  enabled: boolean,
) =>
  useQuery<EggQualityBatchRow[]>({
    queryKey: eggQualityKeys.batches(weekStart ?? "", supplierId, cedisIds),
    queryFn: () => {
      if (!weekStart) return Promise.resolve([]);
      return getEggQualityBatches(weekStart, supplierId, cedisIds);
    },
    enabled: enabled && !!weekStart,
  });
