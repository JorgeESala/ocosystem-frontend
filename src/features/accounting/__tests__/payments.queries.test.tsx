import { describe, expect, it, vi, beforeEach } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import {
  useCreateCompensationPaymentFromAP,
  useCreatePayment,
} from "../api/payments.queries";
import {
  createCompensationPaymentFromAP,
  createPayment,
} from "../api/payments.api";
import { clientSummaryKeys } from "../api/client-summary.keys";
import { accountsPayableMovementKeys } from "../api/movements.keys";

vi.mock("../api/payments.api", async (importOriginal) => {
  const original = await importOriginal<typeof import("../api/payments.api")>();
  return {
    ...original,
    createPayment: vi.fn(async () => ({}) as never),
    createCompensationPaymentFromAP: vi.fn(async () => ({}) as never),
  };
});

const createWrapper = (queryClient: QueryClient) => {
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

const newQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

describe("useCreatePayment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("invalidates the client statement and movement history after a payment", async () => {
    const queryClient = newQueryClient();
    const clientSummaryKey = clientSummaryKeys.detail(
      "egg",
      5,
      "2026-11-01",
      "2026-11-30",
    );
    const movementKey = accountsPayableMovementKeys.listByAccount("egg", 42);
    queryClient.setQueryData(clientSummaryKey, { movements: [] });
    queryClient.setQueryData(movementKey, []);

    const { result } = renderHook(() => useCreatePayment(), {
      wrapper: createWrapper(queryClient),
    });

    act(() => {
      result.current.mutate({
        accountsPaymentId: 42,
        payerId: 5,
        receiverId: 12,
        amount: 1400,
        paymentDate: "2026-11-30",
        paymentMethod: "DEPOSIT",
      });
    });

    await waitFor(() => expect(createPayment).toHaveBeenCalledTimes(1));

    await waitFor(() => {
      expect(queryClient.getQueryState(clientSummaryKey)?.isInvalidated).toBe(
        true,
      );
      expect(queryClient.getQueryState(movementKey)?.isInvalidated).toBe(true);
    });
  });

  it("invalidates the client statement after a compensation", async () => {
    const queryClient = newQueryClient();
    const clientSummaryKey = clientSummaryKeys.detail(
      "egg",
      5,
      "2026-11-01",
      "2026-11-30",
    );
    queryClient.setQueryData(clientSummaryKey, { movements: [] });

    const { result } = renderHook(() => useCreateCompensationPaymentFromAP(), {
      wrapper: createWrapper(queryClient),
    });

    act(() => {
      result.current.mutate({
        branchCedisAccountsPayableId: 42,
        cedisSupplierAccountsPayableId: 43,
        amount: 1400,
        date: "2026-11-30",
        folio: "2417",
      });
    });

    await waitFor(() =>
      expect(createCompensationPaymentFromAP).toHaveBeenCalledTimes(1),
    );

    await waitFor(() =>
      expect(queryClient.getQueryState(clientSummaryKey)?.isInvalidated).toBe(
        true,
      ),
    );
  });
});
