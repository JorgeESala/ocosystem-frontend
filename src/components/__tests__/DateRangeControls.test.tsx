import { fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import DateRangeControls from "../DateRangeControls";
import { resolvePreset, type DateRange } from "@/utils/dateRangePresets";

vi.mock("@/components/DateRangePicker", () => ({
  default: ({
    startDate,
    endDate,
    onChange,
  }: {
    startDate?: Date | null;
    endDate?: Date | null;
    onChange?: (start: Date | null, end: Date | null) => void;
  }) => (
    <div data-testid="mock-picker">
      <span data-testid="picker-start">
        {startDate
          ? `${startDate.getFullYear()}-${startDate.getMonth() + 1}-${startDate.getDate()}`
          : "none"}
      </span>
      <span data-testid="picker-end">
        {endDate
          ? `${endDate.getFullYear()}-${endDate.getMonth() + 1}-${endDate.getDate()}`
          : "none"}
      </span>
      <button
        type="button"
        onClick={() => onChange?.(new Date(2026, 11, 20), null)}
      >
        elegir inicio
      </button>
    </div>
  ),
}));

const NOW = new Date(2026, 11, 2, 12);

const Harness = ({
  initial,
  now = NOW,
}: {
  initial?: DateRange;
  now?: Date;
}) => {
  const [value, setValue] = useState<DateRange>(
    () => initial ?? resolvePreset("last30", now),
  );

  return <DateRangeControls value={value} onChange={setValue} now={now} />;
};

describe("DateRangeControls", () => {
  it("renders the pinned presets and highlights the active one", () => {
    render(<Harness initial={resolvePreset("last30", NOW)} />);

    const presets = within(screen.getByTestId("date-range-presets"));
    expect(presets.getByRole("button", { name: "Hoy" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(presets.getByRole("button", { name: "30D" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(presets.getByRole("button", { name: "Mes pasado" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("applies a preset and updates the date picker", () => {
    render(<Harness initial={resolvePreset("last30", NOW)} />);

    fireEvent.click(screen.getByRole("button", { name: "Mes pasado" }));

    expect(screen.getByTestId("picker-start")).toHaveTextContent("2026-11-1");
    expect(screen.getByTestId("picker-end")).toHaveTextContent("2026-11-30");
    expect(screen.getByRole("button", { name: "Mes pasado" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "7D" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.getByTestId("date-range-summary")).toHaveTextContent(
      "Mes pasado · 1 – 30 nov 2026",
    );
  });

  it("applies presets from the more menu", () => {
    render(<Harness />);

    fireEvent.click(screen.getByRole("button", { name: /más rangos/i }));
    fireEvent.click(screen.getByText("Esta semana"));

    expect(screen.getByTestId("picker-start")).toHaveTextContent("2026-11-30");
    expect(screen.getByTestId("picker-end")).toHaveTextContent("2026-12-2");
    expect(screen.getByTestId("date-range-summary")).toHaveTextContent(
      "Esta semana",
    );
  });

  it("moves to the previous period and blocks the future", () => {
    render(<Harness initial={resolvePreset("last30", NOW)} />);

    const next = screen.getByRole("button", { name: "Periodo siguiente" });
    expect(next).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Periodo anterior" }));

    expect(screen.getByTestId("picker-start")).toHaveTextContent("2026-10-4");
    expect(screen.getByTestId("picker-end")).toHaveTextContent("2026-11-2");
    expect(next).toBeEnabled();

    fireEvent.click(next);

    expect(screen.getByTestId("picker-start")).toHaveTextContent("2026-11-3");
    expect(screen.getByTestId("picker-end")).toHaveTextContent("2026-12-2");
  });

  it("keeps month stepping after moving away from the active month", () => {
    render(<Harness initial={resolvePreset("lastMonth", NOW)} />);

    const previous = screen.getByRole("button", { name: "Periodo anterior" });
    fireEvent.click(previous);
    fireEvent.click(previous);

    expect(screen.getByTestId("picker-start")).toHaveTextContent("2026-9-1");
    expect(screen.getByTestId("picker-end")).toHaveTextContent("2026-9-30");

    fireEvent.click(screen.getByRole("button", { name: "Periodo siguiente" }));
    expect(screen.getByTestId("picker-start")).toHaveTextContent("2026-10-1");
    expect(screen.getByTestId("picker-end")).toHaveTextContent("2026-10-31");
    expect(screen.getByRole("button", { name: "Mes pasado" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );

    fireEvent.click(screen.getByRole("button", { name: "Periodo siguiente" }));
    expect(screen.getByTestId("picker-start")).toHaveTextContent("2026-11-1");
    expect(screen.getByTestId("picker-end")).toHaveTextContent("2026-11-30");
    expect(screen.getByRole("button", { name: "Mes pasado" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("keeps the range valid when the picker clears the end", () => {
    render(<Harness initial={resolvePreset("last30", NOW)} />);

    fireEvent.click(screen.getByRole("button", { name: "elegir inicio" }));

    expect(screen.getByTestId("picker-start")).toHaveTextContent("2026-12-20");
    expect(screen.getByTestId("picker-end")).toHaveTextContent("2026-12-20");
  });

  it("shows a custom range without an active preset", () => {
    render(
      <Harness
        initial={{
          start: new Date(2026, 10, 5),
          end: new Date(2026, 10, 9),
        }}
      />,
    );

    expect(screen.getByRole("button", { name: "Hoy" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.getByTestId("date-range-summary")).toHaveTextContent(
      "5 – 9 nov 2026",
    );
  });

  it("keeps the selected week visible when today is also monday", () => {
    const monday = new Date(2026, 10, 30, 12);

    render(<Harness now={monday} initial={resolvePreset("today", monday)} />);

    fireEvent.click(screen.getByRole("button", { name: /más rangos/i }));
    fireEvent.click(screen.getByText("Esta semana"));

    expect(screen.getByRole("button", { name: "Hoy" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.getByTestId("date-range-summary")).toHaveTextContent(
      "Esta semana · 30 nov 2026",
    );
  });
});
