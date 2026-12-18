import { describe, expect, it, vi } from "vitest";
import * as XLSX from "xlsx";
import type { ReceivedMoneyReport } from "@/features/branches/cash-receipts/types";
import {
  defaultReceivedMoneyRange,
  exportReceivedMoneyReport,
  formatReportDate,
  receivedMoneyFileName,
  receivedMoneySheet,
  receivedMoneyUnitKey,
} from "../utils/receivedMoneyReport";

vi.mock("xlsx", () => ({
  utils: {
    book_new: vi.fn(() => ({})),
    aoa_to_sheet: vi.fn(() => ({})),
    book_append_sheet: vi.fn(),
  },
  writeFile: vi.fn(),
}));

const baseReport: ReceivedMoneyReport = {
  from: "2026-12-01",
  to: "2026-12-07",
  excludeChicken: false,
  businessUnits: [
    { businessUnitId: 1, businessUnitName: "Pollo" },
    { businessUnitId: 2, businessUnitName: "Huevo" },
    { businessUnitId: 3, businessUnitName: "Verduras" },
  ],
  rows: [
    {
      branchId: 1,
      branchName: "Norte",
      periodStart: "2026-11-24",
      periodEnd: "2026-11-30",
      receivedDates: ["2026-12-01", "2026-12-03"],
      receivedTotal: 1300,
      hasBreakdown: true,
      amounts: [
        { businessUnitId: 1, businessUnitName: "Pollo", receivedCash: 1000 },
        { businessUnitId: 2, businessUnitName: "Huevo", receivedCash: 200 },
        { businessUnitId: 3, businessUnitName: "Verduras", receivedCash: 100 },
      ],
    },
    {
      branchId: 2,
      branchName: "Sur",
      periodStart: "2026-11-24",
      periodEnd: "2026-11-30",
      receivedDates: ["2026-12-02"],
      receivedTotal: 500,
      hasBreakdown: false,
      amounts: [],
    },
  ],
  totalReceived: 1800,
  totalsByBusinessUnit: [
    { businessUnitId: 1, businessUnitName: "Pollo", receivedCash: 1000 },
    { businessUnitId: 2, businessUnitName: "Huevo", receivedCash: 200 },
    { businessUnitId: 3, businessUnitName: "Verduras", receivedCash: 100 },
  ],
  omittedNoBreakdownReceipts: 0,
  omittedNoBreakdownTotal: 0,
};

describe("receivedMoneyReport utilities", () => {
  it("defaults to the last seven complete days", () => {
    const range = defaultReceivedMoneyRange(new Date(2026, 11, 18, 15, 30));

    expect(range.start).toEqual(new Date(2026, 11, 11));
    expect(range.end).toEqual(new Date(2026, 11, 17));
  });

  it("builds unit keys and report dates", () => {
    expect(
      receivedMoneyUnitKey({ businessUnitId: 1, businessUnitName: "Pollo" }),
    ).toBe("id:1");
    expect(
      receivedMoneyUnitKey({ businessUnitId: null, businessUnitName: " Huevo " }),
    ).toBe("name:huevo");
    expect(formatReportDate("2026-12-01")).toBe("01/12/2026");
    expect(formatReportDate("sin-fecha")).toBe("sin-fecha");
  });

  it("builds the sheet with dynamic units, blank cells, totals and notes", () => {
    const sheet = receivedMoneySheet(baseReport);

    expect(sheet.name).toBe("Dinero recibido");
    expect(sheet.rows[0]).toEqual([
      "Sucursal",
      "Pollo",
      "Huevo",
      "Verduras",
      "Total recibido",
      "Cuentas desde",
      "Cuentas hasta",
      "Recibido el",
    ]);
    expect(sheet.rows[1]).toEqual([
      "Norte",
      1000,
      200,
      100,
      1300,
      "24/11/2026",
      "30/11/2026",
      "01/12/2026, 03/12/2026",
    ]);
    expect(sheet.rows[2]).toEqual([
      "Sur",
      "",
      "",
      "",
      500,
      "24/11/2026",
      "30/11/2026",
      "02/12/2026",
    ]);
    expect(sheet.rows[3]).toEqual([
      "Total",
      1000,
      200,
      100,
      1800,
      "",
      "",
      "",
    ]);
    expect(sheet.rows[5]).toEqual([
      "Filtrado por fecha de recepción: 01/12/2026 al 07/12/2026.",
    ]);
    expect(sheet.rows[6]).toEqual([
      "Una fila por sucursal: si hay varias recepciones en el rango, los montos se suman y el periodo y las fechas se combinan.",
    ]);
    expect(sheet.rows[7]).toEqual([
      "Las celdas vacías indican recepciones sin desglose o desglose parcial por unidad de negocio; su monto está incluido en Total recibido.",
    ]);
    expect(sheet.cols).toHaveLength(8);
  });

  it("names the sin pollo sheet and file and notes omitted receipts", () => {
    const report: ReceivedMoneyReport = {
      ...baseReport,
      excludeChicken: true,
      businessUnits: [
        { businessUnitId: 2, businessUnitName: "Huevo" },
        { businessUnitId: 3, businessUnitName: "Verduras" },
      ],
      rows: [
        {
          ...baseReport.rows[0],
          receivedTotal: 300,
          amounts: [
            { businessUnitId: 2, businessUnitName: "Huevo", receivedCash: 200 },
            {
              businessUnitId: 3,
              businessUnitName: "Verduras",
              receivedCash: 100,
            },
          ],
        },
      ],
      totalReceived: 300,
      totalsByBusinessUnit: [
        { businessUnitId: 2, businessUnitName: "Huevo", receivedCash: 200 },
        { businessUnitId: 3, businessUnitName: "Verduras", receivedCash: 100 },
      ],
      omittedNoBreakdownReceipts: 1,
      omittedNoBreakdownTotal: 500,
    };

    expect(receivedMoneyFileName(report)).toBe(
      "dinero-recibido-sin-pollo-2026-12-01_2026-12-07.xlsx",
    );
    const sheet = receivedMoneySheet(report);
    expect(sheet.name).toBe("Dinero recibido sin pollo");
    expect(sheet.rows[0]).toEqual([
      "Sucursal",
      "Huevo",
      "Verduras",
      "Total recibido",
      "Cuentas desde",
      "Cuentas hasta",
      "Recibido el",
    ]);
    expect(sheet.rows.some((row) => String(row[0]).includes("sin pollo"))).toBe(
      true,
    );
    expect(
      sheet.rows.some((row) =>
        String(row[0]).includes("Se omitieron 1 recepción(es)"),
      ),
    ).toBe(true);
  });

  it("writes the workbook with the report file name", () => {
    exportReceivedMoneyReport(baseReport);

    expect(XLSX.writeFile).toHaveBeenCalledWith(
      expect.anything(),
      "dinero-recibido-2026-12-01_2026-12-07.xlsx",
    );
  });
});
