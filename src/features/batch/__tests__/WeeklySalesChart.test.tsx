import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  CustomTooltip,
  WeeklySalesChart,
} from "../components/WeeklySalesChart";
import { formatMXN } from "@/utils/moneyNumbers";

const mocks = vi.hoisted(() => ({
  useWeeklySalesReport: vi.fn(),
}));

vi.mock("../api/batch.queries", () => ({
  useWeeklySalesReport: mocks.useWeeklySalesReport,
}));

vi.mock("recharts", async () => {
  const actual = await vi.importActual<typeof import("recharts")>("recharts");
  const { MockResponsiveContainer } = await import("@/test/rechartsMock");
  return {
    ...actual,
    ResponsiveContainer: MockResponsiveContainer,
  };
});

describe("WeeklySalesChart", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("muestra las gráficas de ventas reales y ventas del aliado", () => {
    mocks.useWeeklySalesReport.mockReturnValue({
      data: [
        {
          weekStart: "2030-01-06",
          totalQuantity: 360,
          totalSales: 900,
          supplierBreakdown: [
            {
              supplierId: 1,
              supplierName: "Proveedor",
              totalQuantity: 360,
              totalSales: 900,
            },
          ],
          allyQuantity: 720,
          allyWeight: 60,
          allySales: 400,
        },
        {
          weekStart: "2030-01-13",
          totalQuantity: 0,
          totalSales: 0,
          supplierBreakdown: [],
          allyQuantity: 0,
          allyWeight: 0,
          allySales: 0,
        },
      ],
      isLoading: false,
    });

    render(
      <WeeklySalesChart
        unitType="EGG"
        startDate={new Date("2030-01-06T12:00:00")}
        endDate={new Date("2030-01-19T12:00:00")}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Ventas por Semana" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Clientes" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Aliados" }),
    ).toBeInTheDocument();
    const clientsChart = screen.getByTestId("weekly-sales-clients-chart");
    const allyChart = screen.getByTestId("weekly-sales-ally-chart");
    expect(clientsChart).toBeInTheDocument();
    expect(allyChart).toBeInTheDocument();
    expect(clientsChart).toHaveAttribute("data-y-max", "900");
    expect(allyChart).toHaveAttribute("data-y-max", "900");
    expect(screen.getByText("Total Vendido")).toBeInTheDocument();
    expect(screen.getByText("Total Ventas")).toBeInTheDocument();
    expect(screen.getByText("Por proveedor")).toBeInTheDocument();
    expect(screen.getAllByText(formatMXN(900)).length).toBeGreaterThan(0);
    expect(screen.getAllByText(formatMXN(400)).length).toBeGreaterThan(0);
  });

  it("muestra un aviso en la gráfica del aliado cuando no hay ventas de aliado", () => {
    mocks.useWeeklySalesReport.mockReturnValue({
      data: [
        {
          weekStart: "2030-01-06",
          totalQuantity: 360,
          totalSales: 900,
          supplierBreakdown: [],
          allyQuantity: 0,
          allyWeight: 0,
          allySales: 0,
        },
      ],
      isLoading: false,
    });

    render(
      <WeeklySalesChart
        unitType="EGG"
        startDate={new Date("2030-01-06T12:00:00")}
        endDate={new Date("2030-01-12T12:00:00")}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Ventas por Semana" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Clientes" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Aliados" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("No hay ventas de aliados en este periodo."),
    ).toBeInTheDocument();
  });

  it("muestra aves, kilos y proveedor en ventas de pollo vivo", () => {
    mocks.useWeeklySalesReport.mockReturnValue({
      data: [
        {
          weekStart: "2030-01-06",
          totalQuantity: 60,
          totalSales: 1300,
          supplierBreakdown: [
            {
              supplierId: 1,
              supplierName: "Proveedor Pollo",
              totalQuantity: 60,
              totalSales: 1300,
            },
          ],
          allyQuantity: 20,
          allyWeight: 40,
          allySales: 400,
        },
      ],
      isLoading: false,
    });

    render(
      <WeeklySalesChart
        unitType="LIVE_CHICKEN"
        startDate={new Date("2030-01-06T12:00:00")}
        endDate={new Date("2030-01-12T12:00:00")}
      />,
    );

    expect(screen.getByText("Por proveedor")).toBeInTheDocument();
    expect(screen.getByText("Proveedor Pollo")).toBeInTheDocument();
    expect(screen.getAllByText("40.00 kg").length).toBeGreaterThan(0);
    expect(screen.getByText(formatMXN(1300))).toBeInTheDocument();
  });
});

describe("WeeklySalesChart tooltip", () => {
  it("muestra el detalle de ventas reales", () => {
    render(
      <CustomTooltip
        active
        label="Semana 1"
        unitType="EGG"
        payload={[
          {
            value: 900,
            name: "totalSales",
            dataKey: "totalSales",
            payload: { totalQuantity: 360, totalSales: 900 },
          },
        ]}
      />,
    );

    expect(screen.getByText("Semana 1")).toBeInTheDocument();
    expect(screen.getByText("Clientes")).toBeInTheDocument();
    expect(screen.getByTitle("Cajas")).toHaveTextContent("1");
    expect(screen.getAllByText(formatMXN(900)).length).toBeGreaterThan(0);
  });

  it("muestra el detalle del aliado con kilos en pollo vivo", () => {
    render(
      <CustomTooltip
        active
        ally
        label="Semana 1"
        unitType="LIVE_CHICKEN"
        payload={[
          {
            value: 400,
            name: "allySales",
            dataKey: "allySales",
            payload: { allyQuantity: 20, allySales: 400, allyWeight: 40 },
          },
        ]}
      />,
    );

    expect(screen.getByText("Aliados")).toBeInTheDocument();
    expect(screen.getByText("20 aves")).toBeInTheDocument();
    expect(screen.getByText("40.00 kg")).toBeInTheDocument();
    expect(screen.getAllByText(formatMXN(400)).length).toBeGreaterThan(0);
  });

  it("no renderiza nada inactivo", () => {
    const { container } = render(<CustomTooltip unitType="EGG" />);
    expect(container).toBeEmptyDOMElement();
  });
});
