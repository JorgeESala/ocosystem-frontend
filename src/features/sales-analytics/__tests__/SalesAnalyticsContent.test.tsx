import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import SalesAnalyticsContent from "../components/SalesAnalyticsContent";
import { useSalesAnalytics } from "../api/salesAnalytics.queries";
import type { SalesAnalyticsDTO } from "../types";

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

const branches = [
  { id: 1, name: "Roneli" },
  { id: 2, name: "Saban" },
  { id: 3, name: "Esperanza" },
];

vi.mock("@/features/branches/branch/branch.queries", () => ({
  useBranches: vi.fn(() => ({ data: branches, isLoading: false })),
}));

const analyticsData: SalesAnalyticsDTO = {
  startDate: "2026-08-01",
  endDate: "2026-08-01",
  dailySales: [
    {
      date: "2026-08-01",
      chickenByBranch: { Roneli: 130 },
      eggsByBranch: {},
      totalChicken: 130,
      totalEggs: 0,
    },
  ],
  weeklySummary: [],
  branchGrowth: [],
  summary: {
    totalChicken: 130,
    totalEggs: 0,
    chickenGrowth: 0,
    eggsGrowth: 0,
    avgDailyChicken: 130,
    avgDailyEggs: 0,
    daysInRange: 1,
  },
};

vi.mock("../api/salesAnalytics.queries", () => ({
  useSalesAnalytics: vi.fn(() => ({
    data: analyticsData,
    isLoading: false,
    refetch: vi.fn(),
  })),
}));

describe("SalesAnalyticsContent - branch selection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("auto-selects all branches when they first load", () => {
    render(<SalesAnalyticsContent />);

    expect(
      screen
        .getAllByText("Roneli")
        .some((el) => el.closest('[data-testid="flowbite-badge"]')),
    ).toBe(true);
    expect(
      screen
        .getAllByText("Saban")
        .some((el) => el.closest('[data-testid="flowbite-badge"]')),
    ).toBe(true);
    expect(
      screen
        .getAllByText("Esperanza")
        .some((el) => el.closest('[data-testid="flowbite-badge"]')),
    ).toBe(true);
  });

  it("keeps all branches deselected after unselecting via select all", () => {
    render(<SalesAnalyticsContent />);

    fireEvent.click(screen.getByText("Seleccionar sucursales"));
    fireEvent.click(screen.getByText("Seleccionar todas"));

    expect(screen.getByText("Ninguna seleccionada")).toBeInTheDocument();
    expect(
      screen
        .queryAllByText("Saban")
        .some((el) => el.closest('[data-testid="flowbite-badge"]')),
    ).toBe(false);
  });

  it("uses the shared range and hides its own date controls", () => {
    const start = new Date(2026, 10, 1);
    const end = new Date(2026, 10, 30);

    render(
      <SalesAnalyticsContent
        startDate={start}
        endDate={end}
        hideDateControls
      />,
    );

    expect(screen.queryByRole("button", { name: "7 dias" })).toBeNull();
    expect(screen.queryAllByRole("textbox")).toHaveLength(0);
    expect(vi.mocked(useSalesAnalytics)).toHaveBeenCalledWith(
      [1, 2, 3],
      start,
      end,
    );
  });

  it("applies its own presets when uncontrolled", () => {
    render(<SalesAnalyticsContent />);

    fireEvent.click(screen.getByRole("button", { name: "7 dias" }));

    const calls = vi.mocked(useSalesAnalytics).mock.calls;
    const lastCall = calls[calls.length - 1];
    expect(lastCall?.[0]).toEqual([1, 2, 3]);

    const start = lastCall?.[1] as Date;
    const end = lastCall?.[2] as Date;
    const days = (end.getTime() - start.getTime()) / 86_400_000;
    expect(days).toBeGreaterThan(6.9);
    expect(days).toBeLessThan(7.1);
  });

  it("updates its internal range from the datepickers", () => {
    render(<SalesAnalyticsContent />);

    const picks = screen.getAllByRole("button", { name: "elegir fecha" });
    fireEvent.click(picks[0]);
    fireEvent.click(picks[1]);

    expect(vi.mocked(useSalesAnalytics)).toHaveBeenLastCalledWith(
      [1, 2, 3],
      new Date(2026, 9, 15),
      new Date(2026, 9, 15),
    );
  });
});
