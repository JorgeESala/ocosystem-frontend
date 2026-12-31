import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  useCashFlowFeedAlerts,
  useDismissCashFlowFeedAlert,
} from "../api/eggCashFlow.queries";

const apiMocks = vi.hoisted(() => ({
  getFeedAlerts: vi.fn(),
  dismissFeedAlert: vi.fn(),
}));

vi.mock("../api/eggCashFlow.api", () => ({
  eggCashFlowApi: apiMocks,
}));

const createWrapper = (queryClient = new QueryClient()) => {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { queryClient, wrapper };
};

describe("egg cash flow feed alert queries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("consulta los avisos por unidad", async () => {
    const alerts = [
      {
        id: 41,
        movementDate: "2026-10-05",
        sourceType: "EXPENSE" as const,
        sourceId: 17,
        reason: "SKIPPED_CLOSED_WEEK" as const,
        detail: "No se registró porque la semana está cerrada.",
        createdAt: "2026-10-12T10:00:00",
      },
    ];
    apiMocks.getFeedAlerts.mockResolvedValue(alerts);
    const { wrapper } = createWrapper();

    const { result } = renderHook(() => useCashFlowFeedAlerts("EGG"), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(apiMocks.getFeedAlerts).toHaveBeenCalledOnce();
    expect(result.current.data).toEqual(alerts);
  });

  it("descartar un aviso invalida los datos del flujo de esa unidad", async () => {
    apiMocks.dismissFeedAlert.mockResolvedValue(undefined);
    const { queryClient, wrapper } = createWrapper();
    const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");
    const { result } = renderHook(() => useDismissCashFlowFeedAlert("EGG"), {
      wrapper,
    });

    await act(async () => {
      await result.current.mutateAsync(41);
    });

    expect(apiMocks.dismissFeedAlert).toHaveBeenCalledWith(41);
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["egg-cash-flow", "EGG"],
    });
  });
});
