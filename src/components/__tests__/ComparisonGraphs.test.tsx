import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ComparisonsGraphs from "../ComparisonGraphs";
import { resolvePreset } from "@/utils/dateRangePresets";
import { fetchGraphData } from "@/services/api";

vi.mock("recharts", async () => {
  const actual = await vi.importActual("recharts");
  const { MockResponsiveContainer } = await import("@/test/rechartsMock");
  return { ...actual, ResponsiveContainer: MockResponsiveContainer };
});

const state = vi.hoisted(() => ({ slug: "sucursales" }));

vi.mock("react-router-dom", () => ({
  useParams: () => ({ slug: state.slug }),
}));

vi.mock("@/services/api", () => ({
  fetchBranches: vi.fn(() => Promise.resolve([{ id: 1, name: "Centro" }])),
  fetchCategories: vi.fn(() => Promise.resolve([])),
  fetchGraphData: vi.fn(() => Promise.resolve([])),
}));

vi.mock("../BranchMultiSelect", () => ({
  default: ({ onChange }: { onChange: (ids: number[]) => void }) => (
    <button type="button" onClick={() => onChange([1])}>
      select branch
    </button>
  ),
}));

vi.mock("@/features/sales-analytics/components/SalesAnalyticsContent", () => ({
  default: ({ startDate, endDate }: { startDate?: Date; endDate?: Date }) => (
    <div data-testid="sales-analytics">
      {startDate?.toDateString() ?? "none"}|{endDate?.toDateString() ?? "none"}
    </div>
  ),
}));

vi.mock("@/features/batch/components/live-chicken/MermaComparison", () => ({
  default: () => <div data-testid="merma" />,
}));

const salesRange = () =>
  screen.getByTestId("sales-analytics").textContent?.split("|") ?? [];

describe("ComparisonsGraphs branches date range", () => {
  beforeEach(() => {
    state.slug = "sucursales";
    vi.clearAllMocks();
  });

  it("shows one shared control and passes the range to the sales view", () => {
    render(<ComparisonsGraphs />);

    const { start, end } = resolvePreset("thisMonth");
    expect(screen.getByTestId("date-range-presets")).toBeInTheDocument();
    expect(salesRange()).toEqual([start.toDateString(), end.toDateString()]);

    fireEvent.click(screen.getByRole("button", { name: "Mes pasado" }));

    const previous = resolvePreset("lastMonth");
    expect(salesRange()).toEqual([
      previous.start.toDateString(),
      previous.end.toDateString(),
    ]);
  });

  it("auto-refreshes the sales graph when the preset changes", async () => {
    render(<ComparisonsGraphs />);

    fireEvent.click(screen.getByRole("button", { name: "Ventas" }));
    fireEvent.click(screen.getByRole("button", { name: "select branch" }));
    fireEvent.click(screen.getByRole("button", { name: "7D" }));

    const { start, end } = resolvePreset("last7");
    await waitFor(() =>
      expect(fetchGraphData).toHaveBeenCalledWith(
        expect.objectContaining({
          branchIds: [1],
          startDate: start,
          endDate: end,
        }),
      ),
    );
    expect(
      screen.getByRole("button", { name: "Graficar" }),
    ).toBeInTheDocument();
  });

  it("keeps the legacy pickers for other business units", () => {
    state.slug = "pollo-vivo";
    render(<ComparisonsGraphs />);

    expect(screen.queryByTestId("date-range-presets")).toBeNull();
    expect(screen.getAllByRole("textbox")).toHaveLength(2);
  });
});
