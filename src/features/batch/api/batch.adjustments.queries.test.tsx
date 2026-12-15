import { describe, expect, it, vi, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useCreateAdjustment } from "./batch.adjustments.queries";
import { createAdjustment } from "./batch.adjustments.api";
import { batchKeys } from "./batch.keys";

vi.mock("./batch.adjustments.api", () => ({
  createAdjustment: vi.fn(async () => ({})),
  updateBatchAdjustment: vi.fn(async () => ({})),
}));

const createWrapper = (qc: QueryClient) => {
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={["/business/sucursales/remesas"]}>
        <Routes>
          <Route path="/business/:slug/remesas" element={<>{children}</>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
};

const newQueryClient = () =>
  new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

describe("batch adjustment mutations", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("invalida la lista de remesas después de registrar una baja", async () => {
    const qc = newQueryClient();
    const invalidateSpy = vi.spyOn(qc, "invalidateQueries");

    const { result } = renderHook(() => useCreateAdjustment(), {
      wrapper: createWrapper(qc),
    });

    await act(async () => {
      await result.current.mutateAsync({
        batchId: 7,
        quantity: "3",
        weight: "6",
        reason: "MUERTE",
        adjustmentDate: "2026-10-01",
      });
    });

    expect(createAdjustment).toHaveBeenCalledTimes(1);
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: batchKeys.all,
    });
  });
});
