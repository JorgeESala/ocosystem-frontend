import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RouteOrderSectionSummary } from "../components/RouteOrderSectionSummary";
import type { RouteOrderTotals } from "../utils/routeOrderCalc";

const totals = (
  overrides: Partial<RouteOrderTotals> = {},
): RouteOrderTotals => ({
  clientCount: 1,
  clientsWithOrder: 1,
  totalQuantity: 0,
  totalBoxes: 0,
  totalAmount: 0,
  ...overrides,
});

describe("RouteOrderSectionSummary", () => {
  it("muestra pollos sin monto para pollo vivo", () => {
    render(
      <RouteOrderSectionSummary
        unitType="LIVE_CHICKEN"
        internal={totals({ totalQuantity: 1200 })}
        external={totals({ totalQuantity: 300 })}
      />,
    );

    expect(screen.getByText("1,200 pollos")).toBeInTheDocument();
    expect(screen.getByText("300 pollos")).toBeInTheDocument();
    expect(screen.queryByText(/\$/)).not.toBeInTheDocument();
  });

  it("muestra casilleros, cajas y monto para huevo", () => {
    render(
      <RouteOrderSectionSummary
        unitType="EGG"
        internal={totals({
          totalQuantity: 5,
          totalBoxes: 0.4167,
          totalAmount: 325,
        })}
        external={totals()}
      />,
    );

    expect(screen.getByText(/5 casilleros/)).toBeInTheDocument();
    expect(screen.getByText(/0.417 cajas/)).toBeInTheDocument();
    expect(screen.getByText(/\$325\.00/)).toBeInTheDocument();
  });
});
