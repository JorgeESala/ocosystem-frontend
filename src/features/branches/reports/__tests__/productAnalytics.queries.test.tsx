import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fetchProductAnalytics } from "../api/productAnalytics.api";
import { useProductAnalytics } from "../api/productAnalytics.queries";

vi.mock("../api/productAnalytics.api", () => ({
  fetchProductAnalytics: vi.fn(),
  fetchProductDetail: vi.fn(),
}));

const wrapper = (queryClient: QueryClient) => {
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

const newQueryClient = () =>
  new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

describe("useProductAnalytics", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(fetchProductAnalytics).mockResolvedValue({
      startDate: "2026-06-01",
      endDate: "2026-06-07",
      total: 0,
      products: [],
    });
  });

  it("fetches product analytics by default", async () => {
    const start = new Date(2026, 5, 1);
    const end = new Date(2026, 5, 7);

    const { result } = renderHook(() => useProductAnalytics([1], start, end), {
      wrapper: wrapper(newQueryClient()),
    });

    await waitFor(() =>
      expect(fetchProductAnalytics).toHaveBeenCalledWith([1], start, end, {}),
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });

  it("does not fetch when disabled", () => {
    const queryClient = newQueryClient();

    renderHook(
      () =>
        useProductAnalytics([1], new Date(2026, 5, 1), new Date(2026, 5, 7), {
          enabled: false,
        }),
      { wrapper: wrapper(queryClient) },
    );

    expect(fetchProductAnalytics).not.toHaveBeenCalled();
  });
});
