import { describe, expect, it, vi, beforeEach } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useCreateAccountsPayable } from "../api/accounts-payable.queries";
import { createAccountsPayable } from "../api/accounts-payable.api";
import { clientSummaryKeys } from "../api/client-summary.keys";

vi.mock("../api/accounts-payable.api", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("../api/accounts-payable.api")>();
  return {
    ...original,
    createAccountsPayable: vi.fn(async () => ({}) as never),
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

describe("useCreateAccountsPayable", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("invalidates the client statement after creating an account", async () => {
    const queryClient = newQueryClient();
    const clientSummaryKey = clientSummaryKeys.detail(
      "egg",
      7,
      "2026-11-03",
      "2026-12-03",
    );
    queryClient.setQueryData(clientSummaryKey, { movements: [] });

    const { result } = renderHook(() => useCreateAccountsPayable(), {
      wrapper: createWrapper(queryClient),
    });

    act(() => {
      result.current.mutate({
        creditorType: "EGGCEDIS",
        creditorEntityId: 12,
        debtorType: "BRANCH",
        debtorEntityId: 7,
        amount: 1500,
        sourceType: "ADJUSTMENT",
        date: "2026-12-03",
        note: "test",
      });
    });

    await waitFor(() => expect(createAccountsPayable).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(queryClient.getQueryState(clientSummaryKey)?.isInvalidated).toBe(
        true,
      ),
    );
  });
});
