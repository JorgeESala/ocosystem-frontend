import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 15, 12, 0, 0));
    vi.mocked(fetchGraphData).mockResolvedValue([]);
  });

  afterEach(() => {
    vi.useRealTimers();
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

  it("shows the percentage summary above the charts for yearly modes", async () => {
    vi.mocked(fetchGraphData).mockResolvedValue([
      { label: "01 dic", "Centro 2026": 120, "Centro 2025": 100 },
      { label: "02 dic", "Centro 2026": 80, "Centro 2025": 50 },
    ]);
    render(<ComparisonsGraphs />);

    fireEvent.click(screen.getByRole("button", { name: "Ventas" }));
    fireEvent.click(screen.getByRole("button", { name: "select branch" }));
    fireEvent.click(screen.getByRole("button", { name: "Graficar" }));

    const summary = await screen.findByTestId("comparison-summary");
    expect(within(summary).getByText("Centro")).toBeInTheDocument();
    expect(
      within(summary).getByText("200 actual · 150 anterior"),
    ).toBeInTheDocument();
    expect(within(summary).getByText("+33.3%")).toBeInTheDocument();
    expect(screen.getByText("Comparación de periodos")).toBeInTheDocument();
  });

  it("shows category rows and handles new or empty comparisons", async () => {
    vi.mocked(fetchGraphData).mockResolvedValue([
      {
        label: "ene",
        "Centro - Pollo 2026": 120,
        "Centro - Pollo 2025": 100,
        "Centro - Huevo 2026": 40,
        "Centro - Huevo 2025": 0,
        "Norte 2026": 0,
        "Norte 2025": 0,
        "Sur 2026": 50,
        "Sur 2025": 100,
      },
    ]);
    render(<ComparisonsGraphs />);

    fireEvent.click(screen.getByRole("button", { name: "Ventas" }));
    fireEvent.click(screen.getByRole("button", { name: "select branch" }));
    fireEvent.click(screen.getByRole("button", { name: "Graficar" }));

    const summary = await screen.findByTestId("comparison-summary");
    expect(within(summary).getByText("Centro - Pollo")).toBeInTheDocument();
    expect(within(summary).getByText("+20.0%")).toBeInTheDocument();
    expect(within(summary).getByText("Centro - Huevo")).toBeInTheDocument();
    expect(within(summary).getByText("Nuevo")).toBeInTheDocument();
    expect(within(summary).getByText("Norte")).toBeInTheDocument();
    expect(within(summary).getByText("—")).toBeInTheDocument();
    expect(within(summary).getByText("Sur")).toBeInTheDocument();
    expect(within(summary).getByText("-50.0%")).toBeInTheDocument();
  });

  it("keeps the percentage summary working on a 2027 clock", async () => {
    vi.setSystemTime(new Date(2027, 0, 5, 12, 0, 0));
    vi.mocked(fetchGraphData).mockResolvedValue([
      { label: "01 ene", "Centro 2027": 150, "Centro 2026": 100 },
    ]);
    render(<ComparisonsGraphs />);

    fireEvent.click(screen.getByRole("button", { name: "Ventas" }));
    fireEvent.click(screen.getByRole("button", { name: "select branch" }));
    fireEvent.click(screen.getByRole("button", { name: "Graficar" }));

    const summary = await screen.findByTestId("comparison-summary");
    expect(within(summary).getByText("+50.0%")).toBeInTheDocument();
  });

  it("hides the percentage summary for non-yearly frequencies", async () => {
    vi.mocked(fetchGraphData).mockResolvedValue([
      { label: "01 dic", "Centro 2026": 120, "Centro 2025": 100 },
    ]);
    render(<ComparisonsGraphs />);

    fireEvent.click(screen.getByRole("button", { name: "Ventas" }));
    fireEvent.click(screen.getByRole("button", { name: "select branch" }));
    const frequency = document.getElementById("periods") as HTMLSelectElement;
    fireEvent.change(frequency, { target: { value: "daily" } });
    fireEvent.click(screen.getByRole("button", { name: "Graficar" }));

    await waitFor(() =>
      expect(fetchGraphData).toHaveBeenCalledWith(
        expect.objectContaining({ frequency: "daily" }),
      ),
    );
    expect(screen.queryByTestId("comparison-summary")).toBeNull();
  });

  it("updates the percentage summary when the range changes", async () => {
    vi.mocked(fetchGraphData)
      .mockResolvedValueOnce([
        { label: "01 dic", "Centro 2026": 100, "Centro 2025": 100 },
      ])
      .mockResolvedValue([
        { label: "01 nov", "Centro 2026": 200, "Centro 2025": 100 },
      ]);
    render(<ComparisonsGraphs />);

    fireEvent.click(screen.getByRole("button", { name: "Ventas" }));
    fireEvent.click(screen.getByRole("button", { name: "select branch" }));
    fireEvent.click(screen.getByRole("button", { name: "Graficar" }));

    const summary = await screen.findByTestId("comparison-summary");
    expect(within(summary).getByText("0.0%")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Mes pasado" }));

    await waitFor(() =>
      expect(within(summary).getByText("+100.0%")).toBeInTheDocument(),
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
