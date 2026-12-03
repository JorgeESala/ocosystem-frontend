import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import DateRangePicker from "../DateRangePicker";

vi.mock("flowbite-react", () => ({
  Datepicker: ({
    value,
    onChange,
  }: {
    value?: Date | null;
    onChange?: (date: Date | null) => void;
  }) => (
    <div data-testid="mock-datepicker">
      <span data-testid="mock-value">
        {value
          ? `${value.getFullYear()}-${value.getMonth() + 1}-${value.getDate()}`
          : "none"}
      </span>
      <button type="button" onClick={() => onChange?.(new Date(2026, 4, 20))}>
        elegir 20
      </button>
      <button type="button" onClick={() => onChange?.(null)}>
        limpiar
      </button>
    </div>
  ),
}));

const pickers = () => screen.getAllByTestId("mock-datepicker");

describe("DateRangePicker controlled behavior", () => {
  it("updates the visible dates when the range props change", () => {
    const { rerender } = render(
      <DateRangePicker
        startDate={new Date(2026, 5, 1)}
        endDate={new Date(2026, 5, 7)}
        onChange={vi.fn()}
      />,
    );

    expect(within(pickers()[0]).getByTestId("mock-value")).toHaveTextContent(
      "2026-6-1",
    );
    expect(within(pickers()[1]).getByTestId("mock-value")).toHaveTextContent(
      "2026-6-7",
    );

    rerender(
      <DateRangePicker
        startDate={new Date(2026, 4, 1)}
        endDate={new Date(2026, 4, 31)}
        onChange={vi.fn()}
      />,
    );

    expect(within(pickers()[0]).getByTestId("mock-value")).toHaveTextContent(
      "2026-5-1",
    );
    expect(within(pickers()[1]).getByTestId("mock-value")).toHaveTextContent(
      "2026-5-31",
    );
  });

  it("moves the end date to the new start when the start passes it", () => {
    const onChange = vi.fn();
    render(
      <DateRangePicker
        startDate={new Date(2026, 4, 1)}
        endDate={new Date(2026, 4, 7)}
        onChange={onChange}
      />,
    );

    fireEvent.click(
      within(pickers()[0]).getByRole("button", { name: "elegir 20" }),
    );

    expect(onChange).toHaveBeenCalledWith(
      new Date(2026, 4, 20),
      new Date(2026, 4, 20),
    );
  });

  it("keeps the start when only the end is cleared", () => {
    const onChange = vi.fn();
    render(
      <DateRangePicker
        startDate={new Date(2026, 4, 1)}
        endDate={new Date(2026, 4, 7)}
        onChange={onChange}
      />,
    );

    fireEvent.click(
      within(pickers()[1]).getByRole("button", { name: "limpiar" }),
    );

    expect(onChange).toHaveBeenCalledWith(new Date(2026, 4, 1), null);
  });

  it("reports a cleared start without changing the other date", () => {
    const onChange = vi.fn();
    render(
      <DateRangePicker
        startDate={new Date(2026, 4, 1)}
        endDate={new Date(2026, 4, 7)}
        onChange={onChange}
      />,
    );

    fireEvent.click(
      within(pickers()[0]).getByRole("button", { name: "limpiar" }),
    );

    expect(onChange).toHaveBeenCalledWith(null, new Date(2026, 4, 7));
  });
});
