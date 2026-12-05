export const eggQualityKeys = {
  all: ["egg", "quality"] as const,
  weekly: (startDate: string, endDate: string, cedisIds: number[]) =>
    [
      ...eggQualityKeys.all,
      "weekly",
      startDate,
      endDate,
      [...cedisIds].sort((a, b) => a - b).join(","),
    ] as const,
  batches: (weekStart: string, supplierId: number | null, cedisIds: number[]) =>
    [
      ...eggQualityKeys.all,
      "batches",
      weekStart,
      supplierId ?? "ALL",
      [...cedisIds].sort((a, b) => a - b).join(","),
    ] as const,
};
