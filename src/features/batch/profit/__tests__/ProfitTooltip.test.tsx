import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProfitTooltip } from "../components/ProfitTooltip";

describe("ProfitTooltip", () => {
  it("renderiza el contenido en un portal del body al pasar el cursor o enfocar", () => {
    render(
      <ProfitTooltip
        testId="mi-tooltip"
        title="Título"
        content={<p>Fórmula real</p>}
      >
        <span>Valor</span>
      </ProfitTooltip>,
    );

    const trigger = screen.getByTestId("mi-tooltip-trigger");
    expect(screen.queryByTestId("mi-tooltip")).not.toBeInTheDocument();

    fireEvent.mouseEnter(trigger);
    expect(screen.getByTestId("mi-tooltip")).toHaveTextContent("Fórmula real");
    expect(screen.getByTestId("mi-tooltip").parentElement).toBe(document.body);

    fireEvent.mouseLeave(trigger);
    expect(screen.queryByTestId("mi-tooltip")).not.toBeInTheDocument();

    fireEvent.focus(trigger);
    expect(screen.getByTestId("mi-tooltip")).toBeInTheDocument();

    fireEvent.blur(trigger);
    expect(screen.queryByTestId("mi-tooltip")).not.toBeInTheDocument();

    fireEvent.mouseEnter(trigger);
    expect(screen.getByTestId("mi-tooltip")).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByTestId("mi-tooltip")).not.toBeInTheDocument();
  });

  it("recalcula la posición al hacer scroll", () => {
    render(
      <ProfitTooltip
        testId="mi-tooltip"
        title="Título"
        content={<p>Contenido</p>}
      >
        <span>Valor</span>
      </ProfitTooltip>,
    );

    const trigger = screen.getByTestId("mi-tooltip-trigger");
    let rect = {
      top: 400,
      bottom: 420,
      left: 500,
      right: 520,
      width: 20,
      height: 20,
      x: 500,
      y: 400,
      toJSON: () => ({}),
    };
    trigger.getBoundingClientRect = () => rect;
    const tooltip = () => screen.getByTestId("mi-tooltip");

    fireEvent.mouseEnter(trigger);
    const initialTop = tooltip().style.top;
    const initialLeft = tooltip().style.left;

    rect = {
      top: 500,
      bottom: 520,
      left: 600,
      right: 620,
      width: 20,
      height: 20,
      x: 600,
      y: 500,
      toJSON: () => ({}),
    };
    fireEvent.scroll(window);

    expect(tooltip().style.top).not.toBe(initialTop);
    expect(tooltip().style.left).not.toBe(initialLeft);
  });
});
