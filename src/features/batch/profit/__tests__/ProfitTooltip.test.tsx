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

    fireEvent.keyDown(trigger, { key: "Escape" });
    expect(screen.queryByTestId("mi-tooltip")).not.toBeInTheDocument();
  });
});
