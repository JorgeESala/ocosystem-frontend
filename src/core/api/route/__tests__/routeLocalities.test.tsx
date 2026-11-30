import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { reorderRouteLocalities } from "../route.api";
import { useReorderRouteLocalities } from "../routes.queries";
import { http } from "@/shared/api/http";

vi.mock("@/shared/api/http", () => ({
  http: { put: vi.fn() },
}));

const httpPut = vi.mocked(http.put);

const wrapper = ({ children }: { children: ReactNode }) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

describe("route locality order", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    httpPut.mockResolvedValue({
      data: { id: 1, name: "Ruta Centro", localityIds: [2, 1] },
    });
  });

  it("envía el nuevo orden de localidades", async () => {
    const result = await reorderRouteLocalities(1, [2, 1]);

    expect(httpPut).toHaveBeenCalledWith("/api/v1/routes/1/localities/order", {
      localityIds: [2, 1],
    });
    expect(result.localityIds).toEqual([2, 1]);
  });

  it("ejecuta la mutación con la ruta y el orden", async () => {
    const { result } = renderHook(() => useReorderRouteLocalities(), {
      wrapper,
    });

    await result.current.mutateAsync({ routeId: 1, localityIds: [2, 1] });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(httpPut).toHaveBeenCalledWith("/api/v1/routes/1/localities/order", {
      localityIds: [2, 1],
    });
  });
});
