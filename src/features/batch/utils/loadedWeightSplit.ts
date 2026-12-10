export interface LoadedWeightLine {
  lineId: number;
  headCount: number;
  manualWeight: number;
}

export interface LoadedWeightAllocation {
  lineId: number;
  weight: number;
}

export type LoadedWeightSplitError = "manual_exceeds_total" | "no_heads" | null;

export interface LoadedWeightSplitResult {
  allocations: LoadedWeightAllocation[];
  manualTotal: number;
  remainingTotal: number;
  error: LoadedWeightSplitError;
}

const roundWeight = (value: number): number =>
  Math.round((value + Number.EPSILON) * 1000) / 1000;

export const splitLoadedWeight = (
  total: number,
  lines: LoadedWeightLine[],
): LoadedWeightSplitResult => {
  const manualTotal = roundWeight(
    lines.reduce((sum, line) => sum + Math.max(0, line.manualWeight), 0),
  );
  const remaining = roundWeight(total - manualTotal);

  if (remaining < 0) {
    return {
      allocations: [],
      manualTotal,
      remainingTotal: remaining,
      error: "manual_exceeds_total",
    };
  }

  if (remaining === 0) {
    return {
      allocations: [],
      manualTotal,
      remainingTotal: 0,
      error: null,
    };
  }

  const pending = lines.filter(
    (line) => line.manualWeight <= 0 && line.headCount > 0,
  );
  const heads = pending.reduce((sum, line) => sum + line.headCount, 0);

  if (pending.length === 0 || heads <= 0) {
    return {
      allocations: [],
      manualTotal,
      remainingTotal: remaining,
      error: "no_heads",
    };
  }

  let allocated = 0;
  const allocations = pending.map((line, index) => {
    const isLast = index === pending.length - 1;
    const weight = isLast
      ? roundWeight(remaining - allocated)
      : roundWeight((remaining * line.headCount) / heads);
    allocated = roundWeight(allocated + weight);
    return { lineId: line.lineId, weight: Math.max(0, weight) };
  });

  return {
    allocations,
    manualTotal,
    remainingTotal: remaining,
    error: null,
  };
};
