import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { InfoTip } from "../InfoTip";

describe("InfoTip", () => {
  it("aligns to the right edge when requested", () => {
    render(
      <InfoTip title="Ayuda" align="right">
        Contenido de ayuda
      </InfoTip>,
    );

    expect(screen.getByRole("tooltip", { hidden: true })).toHaveClass(
      "right-0",
    );
  });

  it("limits its width to the viewport", () => {
    render(<InfoTip title="Ayuda">Contenido de ayuda</InfoTip>);

    expect(screen.getByRole("tooltip", { hidden: true })).toHaveClass(
      "max-w-[calc(100vw-2rem)]",
    );
  });

  it("supports hover, keyboard focus, and touch interaction", () => {
    render(<InfoTip title="Ayuda">Contenido de ayuda</InfoTip>);

    const trigger = screen.getByLabelText("Ayuda");
    const tooltip = screen.getByRole("tooltip", { hidden: true });

    expect(trigger).toHaveAttribute("tabindex", "0");
    expect(tooltip).toHaveClass("group-hover:block");
    expect(tooltip).toHaveClass("group-focus-within:block");

    trigger.focus();
    expect(trigger).toHaveFocus();

    fireEvent.touchStart(trigger);
    expect(tooltip).toHaveClass("block");

    fireEvent.blur(trigger);
    expect(tooltip).toHaveClass("hidden");
  });
});
