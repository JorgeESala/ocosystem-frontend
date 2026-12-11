import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import BranchProfitChickenReconciliation from "../components/BranchProfitChickenReconciliation";
import type { ChickenReconciliationReportDTO } from "../types";

const report = (
  overrides: Partial<ChickenReconciliationReportDTO> = {},
): ChickenReconciliationReportDTO => ({
  start: "2026-09-01",
  end: "2026-09-07",
  expectedDays: 7,
  branches: [
    {
      branchId: 1,
      branchName: "Norte",
      posSales: 1000,
      batchSales: 1000,
      salesDiff: 0,
      salesVariancePct: 0,
      posQuantity: 10,
      batchQuantity: 10,
      quantityDiff: 0,
      quantityVariancePct: 0,
      status: "MATCH",
      variancePct: 0,
      daysWithPosReport: 7,
      daysWithBatchSales: 7,
      expectedDays: 7,
      missingDates: [],
      daily: [
        {
          date: "2026-09-01",
          posReported: true,
          posSales: 1000,
          batchSales: 1000,
          salesDiff: 0,
          salesVariancePct: 0,
          posQuantity: 10,
          batchQuantity: 10,
          quantityDiff: 0,
          quantityVariancePct: 0,
          status: "MATCH",
        },
      ],
    },
  ],
  ...overrides,
});

const renderSection = (
  props: Partial<
    React.ComponentProps<typeof BranchProfitChickenReconciliation>
  > = {},
) =>
  render(
    <MemoryRouter>
      <BranchProfitChickenReconciliation
        slug="sucursales"
        report={report()}
        scopeLabel="01–07 sep 2026"
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
        {...props}
      />
    </MemoryRouter>,
  );

describe("BranchProfitChickenReconciliation", () => {
  it("keeps the clean state collapsed and opens the branch detail on demand", () => {
    renderSection();

    expect(screen.getByText("Conciliación de pollo")).toBeTruthy();
    expect(screen.getByText("Coincide")).toBeTruthy();
    expect(screen.getAllByText("Pollos (pzas)").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Ventas de pollo").length).toBeGreaterThan(0);
    expect(screen.queryByText("Por sucursal")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /Ver detalle/ }));

    expect(screen.getByText("Por sucursal")).toBeTruthy();
    expect(screen.getAllByText("Norte").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Reportes 7/7 días").length).toBeGreaterThan(0);
  });

  it("renders safely when the backend has not shipped missingDates yet", () => {
    renderSection({
      report: report({
        branches: [
          {
            ...report().branches[0],
            missingDates: undefined as unknown as string[],
          },
        ],
      }),
    });

    expect(screen.getByText("Conciliación de pollo")).toBeTruthy();
    expect(screen.queryByText(/Falta 1 reporte/)).toBeNull();
  });

  it("auto-expands a quantity difference and shows the daily detail", () => {
    renderSection({
      report: report({
        branches: [
          {
            branchId: 1,
            branchName: "Norte",
            posSales: 1000,
            batchSales: 1000,
            salesDiff: 0,
            salesVariancePct: 0,
            posQuantity: 10,
            batchQuantity: 20,
            quantityDiff: 10,
            quantityVariancePct: 50,
            status: "DIFFERENCE",
            variancePct: 50,
            daysWithPosReport: 7,
            daysWithBatchSales: 7,
            expectedDays: 7,
            missingDates: [],
            daily: [
              {
                date: "2026-09-01",
                posReported: true,
                posSales: 1000,
                batchSales: 1000,
                salesDiff: 0,
                salesVariancePct: 0,
                posQuantity: 10,
                batchQuantity: 20,
                quantityDiff: 10,
                quantityVariancePct: 50,
                status: "DIFFERENCE",
              },
              {
                date: "2026-09-02",
                posReported: false,
                posSales: 0,
                batchSales: 200,
                salesDiff: null,
                salesVariancePct: null,
                posQuantity: 0,
                batchQuantity: 5,
                quantityDiff: null,
                quantityVariancePct: null,
                status: "INCOMPLETE",
              },
            ],
          },
        ],
      }),
    });

    expect(screen.getByText(/Diferencia en piezas/)).toBeTruthy();
    expect(screen.getByText("Por sucursal")).toBeTruthy();

    fireEvent.click(screen.getByText("Ver días"));

    expect(screen.getByRole("button", { name: "Por día" })).toBeTruthy();
    expect(screen.getByText("Sin reporte POS · excluido")).toBeTruthy();
  });

  it("surfaces a missing POS report even when the comparable data matches", () => {
    renderSection({
      report: report({
        branches: [
          {
            branchId: 1,
            branchName: "Norte",
            posSales: 1000,
            batchSales: 1000,
            salesDiff: 0,
            salesVariancePct: 0,
            posQuantity: 10,
            batchQuantity: 10,
            quantityDiff: 0,
            quantityVariancePct: 0,
            status: "MATCH",
            variancePct: 0,
            daysWithPosReport: 6,
            daysWithBatchSales: 7,
            expectedDays: 7,
            missingDates: ["2026-09-06"],
            daily: [
              {
                date: "2026-09-06",
                posReported: false,
                posSales: 0,
                batchSales: 200,
                salesDiff: null,
                salesVariancePct: null,
                posQuantity: 0,
                batchQuantity: 5,
                quantityDiff: null,
                quantityVariancePct: null,
                status: "INCOMPLETE",
              },
            ],
          },
        ],
      }),
    });

    expect(screen.getByText(/Falta el reporte POS del/)).toBeTruthy();
    expect(screen.getByText("Por sucursal")).toBeTruthy();

    const uploadLinks = screen.getAllByRole("link", { name: /Subir/ });
    expect(
      uploadLinks.some((link) =>
        link.getAttribute("href")?.includes("branch=1"),
      ),
    ).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Por día" }));
    expect(screen.getByText("Días sin reporte POS")).toBeTruthy();
  });

  it("summarizes multiple missing reports and opens the first missing branch", () => {
    renderSection({
      report: report({
        branches: [
          {
            branchId: 1,
            branchName: "Norte",
            posSales: 1000,
            batchSales: 1000,
            salesDiff: 0,
            salesVariancePct: 0,
            posQuantity: 10,
            batchQuantity: 10,
            quantityDiff: 0,
            quantityVariancePct: 0,
            status: "MATCH",
            variancePct: 0,
            daysWithPosReport: 4,
            daysWithBatchSales: 7,
            expectedDays: 7,
            missingDates: ["2026-09-05", "2026-09-06", "2026-09-07"],
            daily: [],
          },
          {
            branchId: 2,
            branchName: "Sur",
            posSales: 500,
            batchSales: 500,
            salesDiff: 0,
            salesVariancePct: 0,
            posQuantity: 5,
            batchQuantity: 5,
            quantityDiff: 0,
            quantityVariancePct: 0,
            status: "MATCH",
            variancePct: 0,
            daysWithPosReport: 6,
            daysWithBatchSales: 7,
            expectedDays: 7,
            missingDates: ["2026-09-04"],
            daily: [],
          },
        ],
      }),
    });

    expect(
      screen.getByText(/Faltan 4 reportes POS en 2 sucursales/),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Ver faltantes" }));
    expect(screen.getByText("Días sin reporte POS")).toBeTruthy();
  });

  it("shows the failing sales variance in the daily status chip", () => {
    renderSection({
      report: report({
        branches: [
          {
            branchId: 1,
            branchName: "Norte",
            posSales: 1000,
            batchSales: 900,
            salesDiff: -100,
            salesVariancePct: 10,
            posQuantity: 10,
            batchQuantity: 10,
            quantityDiff: 0,
            quantityVariancePct: 0,
            status: "DIFFERENCE",
            variancePct: 10,
            daysWithPosReport: 7,
            daysWithBatchSales: 7,
            expectedDays: 7,
            missingDates: [],
            daily: [
              {
                date: "2026-09-01",
                posReported: true,
                posSales: 1000,
                batchSales: 900,
                salesDiff: -100,
                salesVariancePct: 10,
                posQuantity: 10,
                batchQuantity: 10,
                quantityDiff: 0,
                quantityVariancePct: 0,
                status: "DIFFERENCE",
              },
            ],
          },
        ],
      }),
    });

    fireEvent.click(screen.getByText("Ver días"));

    const tables = screen.getAllByRole("table");
    const dailyTable = tables[tables.length - 1];
    expect(within(dailyTable).getByText("10.0%")).toBeTruthy();
    expect(within(dailyTable).queryByText("0.0%")).toBeNull();
  });

  it("opens the source screens and handles the error state", () => {
    const onRetry = vi.fn();
    renderSection({ report: null, isError: true, onRetry });

    expect(screen.getByText(/No se pudo cargar la conciliación/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
