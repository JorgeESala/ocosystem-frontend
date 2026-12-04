import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ComparisonsGraphs from "../ComparisonGraphs";
import { resolvePreset } from "@/utils/dateRangePresets";
import { fetchGraphData } from "@/services/api";

vi.mock("recharts", async () => {
  const actual = await vi.importActual("recharts");
  const { MockResponsiveContainer } = await import("@/test/rechartsMock");
  return { ...actual, ResponsiveContainer: MockResponsiveContainer };
});

vi.mock("flowbite-react", async () => {
  const actual =
    await vi.importActual<typeof import("flowbite-react")>("flowbite-react");
  return {
    ...actual,
    Datepicker: ({
      value,
      onChange,
    }: {
      value?: Date | null;
      onChange?: (date: Date | null) => void;
    }) => (
      <div>
        <span data-testid="datepicker-value">
          {value?.toDateString() ?? "none"}
        </span>
        <button type="button" onClick={() => onChange?.(new Date(2026, 9, 15))}>
          elegir fecha
        </button>
      </div>
    ),
  };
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
  default: ({
    startDate,
    endDate,
    hideDateControls,
  }: {
    startDate?: Date;
    endDate?: Date;
    hideDateControls?: boolean;
  }) => (
    <div
      data-testid="sales-analytics"
      data-hide-controls={String(hideDateControls)}
    >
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
    expect(screen.getByTestId("sales-analytics")).toHaveAttribute(
      "data-hide-controls",
      "true",
    );
    expect(salesRange()).toEqual([start.toDateString(), end.toDateString()]);

    fireEvent.click(screen.getByRole("button", { name: "Mes pasado" }));

    const previous = resolvePreset("lastMonth");
    expect(salesRange()).toEqual([
      previous.start.toDateString(),
      previous.end.toDateString(),
    ]);
  });

  it("puts the yearly options first and sends monthly_custom", async () => {
    render(<ComparisonsGraphs />);

    fireEvent.click(screen.getByRole("button", { name: "Ventas" }));
    fireEvent.click(screen.getByRole("button", { name: "select branch" }));

    const frequency = document.getElementById("periods") as HTMLSelectElement;
    const options = within(frequency).getAllByRole(
      "option",
    ) as HTMLOptionElement[];

    expect(frequency.value).toBe("daily_custom");
    expect(options.map((option) => [option.textContent, option.value])).toEqual(
      [
        ["Anual por día", "daily_custom"],
        ["Anual por semana", "weekly_custom"],
        ["Anual por mes", "monthly_custom"],
        ["Diario", "daily"],
        ["Semanal", "weekly"],
        ["Mensual", "monthly"],
        ["Por hora", "hourly"],
      ],
    );
    expect(options[options.length - 1]).toBeDisabled();

    fireEvent.change(frequency, { target: { value: "monthly_custom" } });
    fireEvent.click(screen.getByRole("button", { name: "Graficar" }));

    await waitFor(() =>
      expect(fetchGraphData).toHaveBeenCalledWith(
        expect.objectContaining({ frequency: "monthly_custom" }),
      ),
    );

    vi.mocked(fetchGraphData).mockClear();
    fireEvent.change(frequency, { target: { value: "weekly" } });
    fireEvent.click(screen.getByRole("button", { name: "Graficar" }));

    await waitFor(() =>
      expect(fetchGraphData).toHaveBeenCalledWith(
        expect.objectContaining({ frequency: "weekly" }),
      ),
    );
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

  it("covers the comparison sub-tabs", () => {
    render(<ComparisonsGraphs />);

    fireEvent.click(screen.getByRole("button", { name: "Merma" }));
    expect(screen.getByTestId("merma")).toBeInTheDocument();
    expect(screen.queryByTestId("date-range-presets")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Pollo y Huevo" }));
    expect(screen.getByTestId("sales-analytics")).toBeInTheDocument();
    expect(screen.getByTestId("date-range-presets")).toBeInTheDocument();
  });

  it("redraws Ventas with the current range when returning to the tab", async () => {
    render(<ComparisonsGraphs />);

    fireEvent.click(screen.getByRole("button", { name: "Ventas" }));
    fireEvent.click(screen.getByRole("button", { name: "select branch" }));
    fireEvent.click(screen.getByRole("button", { name: "Pollo y Huevo" }));
    vi.mocked(fetchGraphData).mockClear();

    fireEvent.click(screen.getByRole("button", { name: "Ventas" }));

    const { start, end } = resolvePreset("thisMonth");
    await waitFor(() =>
      expect(fetchGraphData).toHaveBeenCalledWith(
        expect.objectContaining({
          branchIds: [1],
          startDate: start,
          endDate: end,
        }),
      ),
    );
  });

  it("keeps the legacy pickers for other business units", () => {
    state.slug = "pollo-vivo";
    render(<ComparisonsGraphs />);

    expect(screen.queryByTestId("date-range-presets")).toBeNull();

    const picks = screen.getAllByRole("button", { name: "elegir fecha" });
    expect(picks).toHaveLength(2);

    fireEvent.click(picks[0]);
    fireEvent.click(picks[1]);

    const expected = new Date(2026, 9, 15).toDateString();
    expect(screen.getAllByTestId("datepicker-value")[0]).toHaveTextContent(
      expected,
    );
    expect(screen.getAllByTestId("datepicker-value")[1]).toHaveTextContent(
      expected,
    );
  });
});
