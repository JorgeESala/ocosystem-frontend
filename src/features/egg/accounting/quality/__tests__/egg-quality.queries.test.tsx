import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import {
  useEggQualityBatches,
  useWeeklyEggQuality,
} from "../egg-quality.queries";

const apiMocks = vi.hoisted(() => ({
  getWeeklyEggQuality: vi.fn(),
  getEggQualityBatches: vi.fn(),
}));

vi.mock("../egg-quality.api", () => ({
  getWeeklyEggQuality: apiMocks.getWeeklyEggQuality,
  getEggQualityBatches: apiMocks.getEggQualityBatches,
}));

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

describe("egg-quality queries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    queryClient.clear();
  });
  it("consulta el reporte semanal", async () => {
    apiMocks.getWeeklyEggQuality.mockResolvedValue([]);

    const { result } = renderHook(
      () => useWeeklyEggQuality("2026-11-02", "2026-11-08", [1]),
      { wrapper },
    );

    await waitFor(() => expect(result.current.data).toEqual([]));
    expect(apiMocks.getWeeklyEggQuality).toHaveBeenCalledWith(
      "2026-11-02",
      "2026-11-08",
      [1],
    );
  });

  it("consulta el detalle cuando hay semana", async () => {
    apiMocks.getEggQualityBatches.mockResolvedValue([]);

    const { result } = renderHook(
      () => useEggQualityBatches("2026-11-02", 10, [1], true),
      { wrapper },
    );

    await waitFor(() => expect(result.current.data).toEqual([]));
    expect(apiMocks.getEggQualityBatches).toHaveBeenCalledWith(
      "2026-11-02",
      10,
      [1],
    );
  });

  it("no consulta cuando está deshabilitado", () => {
    renderHook(() => useEggQualityBatches("2026-11-02", 10, [1], false), {
      wrapper,
    });

    expect(apiMocks.getEggQualityBatches).not.toHaveBeenCalled();
  });
});
