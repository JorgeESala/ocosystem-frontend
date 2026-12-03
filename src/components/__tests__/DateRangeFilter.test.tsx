import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DateRangeFilter } from "../DateRangeFilter";

vi.mock("../DateRangePicker", () => ({
  default: ({
    startDate,
    endDate,
    onChange,
  }: {
    startDate?: Date | null;
    endDate?: Date | null;
    onChange?: (start: Date | null, end: Date | null) => void;
  }) => (
    <div>
      <span data-testid="picker-start">
        {startDate?.toDateString() ?? "none"}
      </span>
      <span data-testid="picker-end">{endDate?.toDateString() ?? "none"}</span>
      <button
        type="button"
        onClick={() => onChange?.(new Date(2026, 5, 10), new Date(2026, 5, 10))}
      >
        cambiar
      </button>
      <button
        type="button"
        onClick={() => onChange?.(null, new Date(2026, 5, 10))}
      >
        cambiar parcial
      </button>
    </div>
  ),
}));

describe("DateRangeFilter", () => {
  it("applies the collapsed range reported by the picker", () => {
    const onChange = vi.fn();

    render(
      <DateRangeFilter
        value={{ start: new Date(2026, 4, 1), end: new Date(2026, 4, 31) }}
        onChange={onChange}
        defaultRange={{
          start: new Date(2026, 4, 1),
          end: new Date(2026, 4, 31),
        }}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "cambiar" }));

    expect(onChange).toHaveBeenCalledWith({
      start: new Date(2026, 5, 10),
      end: new Date(2026, 5, 10),
    });
  });

  it("ignores partial picker changes", () => {
    const onChange = vi.fn();

    render(
      <DateRangeFilter
        value={{ start: new Date(2026, 4, 1), end: new Date(2026, 4, 31) }}
        onChange={onChange}
        defaultRange={{
          start: new Date(2026, 4, 1),
          end: new Date(2026, 4, 31),
        }}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "cambiar parcial" }));

    expect(onChange).not.toHaveBeenCalled();
  });

  it("resets to the default range", () => {
    const onChange = vi.fn();

    render(
      <DateRangeFilter
        value={{ start: new Date(2026, 5, 1), end: new Date(2026, 5, 10) }}
        onChange={onChange}
        defaultRange={{
          start: new Date(2026, 4, 1),
          end: new Date(2026, 4, 31),
        }}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Restablecer/ }));

    expect(onChange).toHaveBeenCalledWith({
      start: new Date(2026, 4, 1),
      end: new Date(2026, 4, 31),
    });
  });
});
