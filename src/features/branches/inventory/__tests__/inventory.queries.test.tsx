import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import {
  useCreateInventoryCount,
  useInventoryConfig,
  useInventoryCountDetail,
  useInventoryCounts,
  useInventoryPreview,
  useInventorySummary,
  useUpdateInventoryConfig,
  useUpdateInventoryCount,
} from "../api/inventory.queries";

const api = vi.hoisted(() => ({
  summary: vi.fn(),
  list: vi.fn(),
  detail: vi.fn(),
  preview: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  config: vi.fn(),
  updateConfig: vi.fn(),
}));

vi.mock("../api/inventory.api", () => ({
  inventoryApi: api,
}));

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
});
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

const payload = {
  scope: "EGG" as const,
  branchId: 1,
  countDate: "2026-12-03",
  countedBy: "María",
  notes: null,
  lines: [],
};

beforeEach(() => {
  vi.clearAllMocks();
  queryClient.clear();
});

describe("inventory queries", () => {
  it("loads the summary with branch ids and asOf", async () => {
    api.summary.mockResolvedValue([{ branchId: 1 }]);
    const { result } = renderHook(
      () => useInventorySummary([2, 1], "2026-12-03"),
      { wrapper },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(api.summary).toHaveBeenCalledWith([2, 1], "2026-12-03");
  });

  it("loads counts with filters", async () => {
    api.list.mockResolvedValue([]);
    const filters = { branchIds: [1], from: null, to: null };
    const { result } = renderHook(() => useInventoryCounts(filters), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(api.list).toHaveBeenCalledWith(filters);
  });

  it("loads detail, preview and config", async () => {
    api.detail.mockResolvedValue({ id: 5 });
    api.preview.mockResolvedValue({ hasPreviousCount: true });
    api.config.mockResolvedValue({ scope: "EGG" });

    const detail = renderHook(() => useInventoryCountDetail(5), { wrapper });
    const preview = renderHook(() => useInventoryPreview(1, "2026-12-03"), {
      wrapper,
    });
    const config = renderHook(() => useInventoryConfig(), { wrapper });

    await waitFor(() => expect(detail.result.current.isSuccess).toBe(true));
    await waitFor(() => expect(preview.result.current.isSuccess).toBe(true));
    await waitFor(() => expect(config.result.current.isSuccess).toBe(true));
    expect(api.detail).toHaveBeenCalledWith(5);
    expect(api.preview).toHaveBeenCalledWith(1, "2026-12-03");
    expect(api.config).toHaveBeenCalled();
  });

  it("keeps queries disabled without a branch or id", () => {
    renderHook(() => useInventorySummary([], "2026-12-03"), { wrapper });
    renderHook(() => useInventoryCounts(null), { wrapper });
    renderHook(() => useInventoryCountDetail(null), { wrapper });
    renderHook(() => useInventoryPreview(null, null), { wrapper });

    expect(api.summary).not.toHaveBeenCalled();
    expect(api.list).not.toHaveBeenCalled();
    expect(api.detail).not.toHaveBeenCalled();
    expect(api.preview).not.toHaveBeenCalled();
  });

  it("runs the create, update and config mutations", async () => {
    api.create.mockResolvedValue({ id: 1 });
    api.update.mockResolvedValue({ id: 1 });
    api.updateConfig.mockResolvedValue({ scope: "EGG" });

    const create = renderHook(() => useCreateInventoryCount(), { wrapper });
    const update = renderHook(() => useUpdateInventoryCount(), { wrapper });
    const config = renderHook(() => useUpdateInventoryConfig(), { wrapper });

    await act(async () => {
      await create.result.current.mutateAsync(payload);
      await update.result.current.mutateAsync({
        id: 1,
        payload,
        reason: "Corrección",
      });
      await config.result.current.mutateAsync({
        scope: "EGG",
        warningPct: 1,
        warningCartons: 1,
        criticalPct: 3,
        criticalCartons: 5,
        maxDaysWithoutCount: 7,
      });
    });

    expect(api.create).toHaveBeenCalledWith(payload);
    expect(api.update).toHaveBeenCalledWith(1, payload, "Corrección");
    expect(api.updateConfig).toHaveBeenCalled();
  });
});
