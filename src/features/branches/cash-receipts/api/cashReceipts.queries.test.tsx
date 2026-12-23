import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { cashReceiptsApi } from "./cashReceipts.api";
import {
  useCashReceiptDetail,
  useCashReceiptPreview,
  useCashReceiptSettings,
  useCashReceiptsList,
  useCreateCashReceipt,
  usePendingCashReceipts,
  useReceivedMoneyReport,
  useUpdateCashReceiptSettings,
  useVoidCashReceipt,
} from "./cashReceipts.queries";

vi.mock("./cashReceipts.api", () => ({
  cashReceiptsApi: {
    pending: vi.fn(async () => ({ branches: [] })),
    receivedMoneyReport: vi.fn(async () => ({ rows: [] })),
    preview: vi.fn(async () => ({ branchId: 1 })),
    list: vi.fn(async () => []),
    detail: vi.fn(async () => ({ id: 1 })),
    settings: vi.fn(async () => []),
    create: vi.fn(async () => ({ id: 1 })),
    void: vi.fn(async () => ({ id: 1 })),
    updateSettings: vi.fn(async () => ({ branchId: 1 })),
  },
}));

const newQueryClient = () =>
  new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

const wrapper =
  (qc: QueryClient) =>
  ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={["/business/sucursales/conciliacion"]}>
        <Routes>
          <Route path="*" element={<>{children}</>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );

describe("cash receipt queries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads pending, preview, history, detail and settings", async () => {
    const qc = newQueryClient();
    const options = { wrapper: wrapper(qc) };

    renderHook(
      () =>
        usePendingCashReceipts([1], "2026-10-04", "2026-10-01", "2026-10-03"),
      options,
    );
    await waitFor(() =>
      expect(cashReceiptsApi.pending).toHaveBeenCalledWith(
        [1],
        "2026-10-04",
        "2026-10-01",
        "2026-10-03",
      ),
    );

    renderHook(
      () => useCashReceiptPreview(1, "2026-10-01", "2026-10-03"),
      options,
    );
    await waitFor(() => expect(cashReceiptsApi.preview).toHaveBeenCalled());

    renderHook(
      () =>
        useCashReceiptsList({
          branchIds: [1],
          from: "2026-10-01",
          to: "2026-10-31",
        }),
      options,
    );
    await waitFor(() => expect(cashReceiptsApi.list).toHaveBeenCalled());

    renderHook(() => useCashReceiptDetail(1), options);
    await waitFor(() => expect(cashReceiptsApi.detail).toHaveBeenCalled());

    renderHook(() => useCashReceiptSettings([1]), options);
    await waitFor(() => expect(cashReceiptsApi.settings).toHaveBeenCalled());
  });

  it("loads the received money report with its filters", async () => {
    const qc = newQueryClient();
    const options = { wrapper: wrapper(qc) };

    renderHook(
      () => useReceivedMoneyReport([1, 2], "2026-12-01", "2026-12-07", true),
      options,
    );
    await waitFor(() =>
      expect(cashReceiptsApi.receivedMoneyReport).toHaveBeenCalledWith(
        [1, 2],
        "2026-12-01",
        "2026-12-07",
        true,
      ),
    );
  });

  it("does not request the received report while it is disabled", async () => {
    const qc = newQueryClient();
    const options = { wrapper: wrapper(qc) };

    renderHook(
      () =>
        useReceivedMoneyReport(
          [1, 2],
          "2026-12-01",
          "2026-12-07",
          false,
          false,
        ),
      options,
    );

    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(cashReceiptsApi.receivedMoneyReport).not.toHaveBeenCalled();
  });

  it("runs create, void and settings mutations", async () => {
    const qc = newQueryClient();
    const options = { wrapper: wrapper(qc) };

    const create = renderHook(() => useCreateCashReceipt(), options);
    await act(async () => {
      await create.result.current.mutateAsync({
        branchId: 1,
        periodStart: "2026-10-01",
        periodEnd: "2026-10-03",
        receivedDate: "2026-10-04",
        receivedMethod: "CASH",
        receivedCash: 100,
      });
    });
    expect(cashReceiptsApi.create).toHaveBeenCalled();

    const voidReceipt = renderHook(() => useVoidCashReceipt(), options);
    await act(async () => {
      await voidReceipt.result.current.mutateAsync({ id: 1, reason: "Error" });
    });
    expect(cashReceiptsApi.void).toHaveBeenCalled();

    const updateSettings = renderHook(
      () => useUpdateCashReceiptSettings(),
      options,
    );
    await act(async () => {
      await updateSettings.result.current.mutateAsync({
        branchId: 1,
        payload: {
          defaultReceiptMethod: "DEPOSIT",
          cashTrackingStartDate: "2026-10-01",
        },
      });
    });
    expect(cashReceiptsApi.updateSettings).toHaveBeenCalled();
  });
});
