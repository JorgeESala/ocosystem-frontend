import { afterEach, describe, expect, it, vi } from "vitest";
import type { Worksheet } from "exceljs";
import type { ReceivedMoneyReport } from "@/features/branches/cash-receipts/types";
import {
  buildReceivedMoneyReportWorkbook,
  defaultReceivedMoneyRange,
  exportReceivedMoneyReport,
  formatReportDate,
  receivedMoneyFileName,
  receivedMoneyUnitKey,
} from "../utils/receivedMoneyReport";

const CURRENCY_FORMAT = '"$" #,##0.00;-"$" #,##0.00;"$" -';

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

const sinPolloReport: ReceivedMoneyReport = {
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

const omittedReport: ReceivedMoneyReport = {
  ...sinPolloReport,
  omittedNoBreakdownReceipts: 2,
  omittedNoBreakdownTotal: 700,
  omittedReceipts: [
    {
      receiptId: 10,
      branchId: 2,
      branchName: "Sur",
      periodStart: "2026-11-24",
      periodEnd: "2026-11-30",
      receivedDate: "2026-12-02",
      receivedTotal: 500,
    },
    {
      receiptId: 11,
      branchId: 1,
      branchName: "Norte",
      periodStart: "2026-11-17",
      periodEnd: "2026-11-23",
      receivedDate: "2026-12-04",
      receivedTotal: 200,
    },
  ],
};

const rowValues = (sheet: Worksheet, rowNumber: number, count: number) =>
  Array.from(
    { length: count },
    (_, index) => sheet.getRow(rowNumber).getCell(index + 1).value ?? null,
  );

const sheetText = (sheet: Worksheet) => {
  const values: string[] = [];
  sheet.eachRow((row) => {
    row.eachCell((cell) => {
      if (cell.value != null) values.push(String(cell.value));
    });
  });
  return values.join(" | ");
};

afterEach(() => {
  vi.restoreAllMocks();
});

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
      receivedMoneyUnitKey({
        businessUnitId: null,
        businessUnitName: " Huevo ",
      }),
    ).toBe("name:huevo");
    expect(formatReportDate("2026-12-01")).toBe("01/12/2026");
    expect(formatReportDate("sin-fecha")).toBe("sin-fecha");
  });

  it("builds the styled sheet with dynamic units, blanks, totals and notes", async () => {
    const workbook = await buildReceivedMoneyReportWorkbook(baseReport);
    const sheet = workbook.getWorksheet("Dinero recibido");

    expect(sheet).toBeTruthy();
    expect(rowValues(sheet!, 1, 8)).toEqual([
      "SUCURSAL",
      "POLLO",
      "HUEVO",
      "VERDURAS",
      "TOTAL RECIBIDO",
      "CUENTAS DESDE",
      "CUENTAS HASTA",
      "RECIBIDO EL",
    ]);
    expect(rowValues(sheet!, 2, 8)).toEqual([
      "Norte",
      1000,
      200,
      100,
      1300,
      "24/11/2026",
      "30/11/2026",
      "01/12/2026, 03/12/2026",
    ]);
    expect(rowValues(sheet!, 3, 8)).toEqual([
      "Sur",
      null,
      null,
      null,
      500,
      "24/11/2026",
      "30/11/2026",
      "02/12/2026",
    ]);
    expect(rowValues(sheet!, 4, 8)).toEqual([
      "Total",
      1000,
      200,
      100,
      1800,
      null,
      null,
      null,
    ]);
    expect(sheet!.getCell("A6").value).toBe(
      "Filtrado por fecha de recepción: 01/12/2026 al 07/12/2026.",
    );
    expect(sheet!.getCell("A7").value).toBe(
      "Una fila por sucursal: si hay varias recepciones en el rango, los montos se suman y el periodo y las fechas se combinan.",
    );
    expect(sheet!.getCell("A8").value).toBe(
      "Las celdas vacías indican recepciones sin desglose o desglose parcial por unidad de negocio; su monto está incluido en Total recibido.",
    );
    expect(sheet!.getCell("B6").isMerged).toBe(true);
    expect(sheet!.getCell("B6").master.address).toBe("A6");
    expect(sheet!.getCell("H8").master.address).toBe("A8");
  });

  it("applies the reference colors, filters, currency format and total emphasis", async () => {
    const workbook = await buildReceivedMoneyReportWorkbook(baseReport);
    const sheet = workbook.getWorksheet("Dinero recibido")!;

    const header = sheet.getCell("A1");
    expect(header.fill).toEqual({
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF146082" },
    });
    expect(header.font).toMatchObject({
      bold: true,
      color: { argb: "FFFFFFFF" },
    });
    expect(sheet.getCell("A2").fill).toEqual({
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFFFFFFF" },
    });
    expect(sheet.getCell("A3").fill).toEqual({
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFC1E5F6" },
    });
    expect(sheet.getCell("A4").fill).toEqual({
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFFFFFFF" },
    });
    expect(sheet.getCell("A4").font?.bold).toBe(true);
    expect(sheet.getCell("E4").font?.bold).toBe(true);
    expect(sheet.getCell("B2").numFmt).toBe(CURRENCY_FORMAT);
    expect(sheet.getCell("E3").numFmt).toBe(CURRENCY_FORMAT);
    expect(sheet.getCell("B3").numFmt).toBe(CURRENCY_FORMAT);
    expect(sheet.getCell("B3").value).toBeNull();
    expect(sheet.getCell("B2").alignment?.horizontal).toBe("right");
    expect(sheet.getCell("A2").alignment?.horizontal).toBe("left");
    expect(sheet.autoFilter).toBe("A1:H3");
    expect(sheet.views).toEqual([{ state: "frozen", ySplit: 1 }]);
  });

  it("formats zero values while keeping missing breakdowns blank", async () => {
    const report: ReceivedMoneyReport = {
      ...baseReport,
      rows: [
        {
          ...baseReport.rows[0],
          amounts: [
            { businessUnitId: 1, businessUnitName: "Pollo", receivedCash: 0 },
          ],
        },
        baseReport.rows[1],
      ],
      totalsByBusinessUnit: baseReport.totalsByBusinessUnit.map((total) =>
        total.businessUnitId === 1 ? { ...total, receivedCash: 0 } : total,
      ),
    };
    const workbook = await buildReceivedMoneyReportWorkbook(report);
    const sheet = workbook.getWorksheet("Dinero recibido")!;

    expect(sheet.getCell("B2").value).toBe(0);
    expect(sheet.getCell("B2").numFmt).toBe(CURRENCY_FORMAT);
    expect(sheet.getCell("B3").value).toBeNull();
    expect(sheet.getCell("B3").numFmt).toBe(CURRENCY_FORMAT);
    expect(sheet.getCell("B4").value).toBe(0);
    expect(sheet.getCell("B4").numFmt).toBe(CURRENCY_FORMAT);
  });

  it("names the sin pollo sheet and file and notes omitted receipts", async () => {
    expect(receivedMoneyFileName(sinPolloReport)).toBe(
      "dinero-recibido-sin-pollo-2026-12-01_2026-12-07.xlsx",
    );
    const workbook = await buildReceivedMoneyReportWorkbook(sinPolloReport);
    const sheet = workbook.getWorksheet("Dinero recibido sin pollo");

    expect(sheet).toBeTruthy();
    expect(rowValues(sheet!, 1, 7)).toEqual([
      "SUCURSAL",
      "HUEVO",
      "VERDURAS",
      "TOTAL RECIBIDO",
      "CUENTAS DESDE",
      "CUENTAS HASTA",
      "RECIBIDO EL",
    ]);
    expect(sheetText(sheet!)).toContain("sin pollo");
    expect(sheetText(sheet!)).toContain("Se omitieron 1 recepción(es)");
  });

  it("builds the styled omitted receipts sheet with receipt details and notes", async () => {
    const workbook = await buildReceivedMoneyReportWorkbook(omittedReport);
    const main = workbook.getWorksheet("Dinero recibido sin pollo")!;
    expect(sheetText(main)).toContain(
      'El detalle está en la hoja "Omitidas sin desglose"',
    );

    const omitted = workbook.getWorksheet("Omitidas sin desglose");
    expect(omitted).toBeTruthy();
    expect(rowValues(omitted!, 1, 5)).toEqual([
      "SUCURSAL",
      "CUENTAS DESDE",
      "CUENTAS HASTA",
      "RECIBIDO EL",
      "TOTAL RECIBIDO",
    ]);
    expect(rowValues(omitted!, 2, 5)).toEqual([
      "Sur",
      "24/11/2026",
      "30/11/2026",
      "02/12/2026",
      500,
    ]);
    expect(rowValues(omitted!, 3, 5)).toEqual([
      "Norte",
      "17/11/2026",
      "23/11/2026",
      "04/12/2026",
      200,
    ]);
    expect(String(omitted!.getCell("A5").value)).toContain(
      "no solo el de Pollo",
    );
    expect(omitted!.getCell("A1").fill).toEqual({
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF146082" },
    });
    expect(omitted!.getCell("A3").fill).toEqual({
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFC1E5F6" },
    });
    expect(omitted!.getCell("E2").numFmt).toBe(CURRENCY_FORMAT);
    expect(omitted!.autoFilter).toBe("A1:E3");
  });

  it("builds the sheet summary and notes when every receipt was omitted", async () => {
    const report: ReceivedMoneyReport = {
      ...sinPolloReport,
      rows: [],
      totalReceived: 0,
      totalsByBusinessUnit: [
        { businessUnitId: 2, businessUnitName: "Huevo", receivedCash: 0 },
        { businessUnitId: 3, businessUnitName: "Verduras", receivedCash: 0 },
      ],
      omittedReceipts: [
        {
          receiptId: 10,
          branchId: 2,
          branchName: "Sur",
          periodStart: "2026-11-24",
          periodEnd: "2026-11-30",
          receivedDate: "2026-12-02",
          receivedTotal: 500,
        },
      ],
    };
    const workbook = await buildReceivedMoneyReportWorkbook(report);
    const sheet = workbook.getWorksheet("Dinero recibido sin pollo")!;

    expect(rowValues(sheet, 2, 7)).toEqual([
      "Total",
      0,
      0,
      0,
      null,
      null,
      null,
    ]);
    expect(sheet.autoFilter).toBeNull();
    expect(sheet.getCell("A4").value).toBe(
      "Filtrado por fecha de recepción: 01/12/2026 al 07/12/2026.",
    );
    expect(sheet.getCell("B4").master.address).toBe("A4");
    expect(workbook.getWorksheet("Omitidas sin desglose")).toBeTruthy();
  });

  it("returns no omitted sheet when there are no omitted receipts", async () => {
    const workbook = await buildReceivedMoneyReportWorkbook(baseReport);

    expect(workbook.getWorksheet("Omitidas sin desglose")).toBeUndefined();
    expect(workbook.worksheets.map((sheet) => sheet.name)).toEqual([
      "Dinero recibido",
    ]);
  });

  it("keeps the summary note when omitted details are not available", async () => {
    const workbook = await buildReceivedMoneyReportWorkbook(sinPolloReport);
    const sheet = workbook.getWorksheet("Dinero recibido sin pollo")!;

    expect(sheetText(sheet)).toContain(
      "Se omitieron 1 recepción(es) sin desglose que incluyen pollo ($500.00 recibidos)",
    );
    expect(workbook.getWorksheet("Omitidas sin desglose")).toBeUndefined();
  });

  it("downloads the styled workbook with the report file name", async () => {
    let exportedBlob: Blob | undefined;
    const createObjectURL = vi.fn((blob: Blob) => {
      exportedBlob = blob;
      return "blob:received-report";
    });
    const revokeObjectURL = vi.fn();
    const originalCreate = URL.createObjectURL;
    const originalRevoke = URL.revokeObjectURL;
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      writable: true,
      value: createObjectURL,
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      writable: true,
      value: revokeObjectURL,
    });
    let downloadedName = "";
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(function (this: HTMLAnchorElement) {
        downloadedName = this.download;
      });

    try {
      await exportReceivedMoneyReport(baseReport);

      expect(createObjectURL).toHaveBeenCalledTimes(1);
      expect(exportedBlob).toBeInstanceOf(Blob);
      expect(downloadedName).toBe("dinero-recibido-2026-12-01_2026-12-07.xlsx");
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(revokeObjectURL).toHaveBeenCalledWith("blob:received-report");
    } finally {
      click.mockRestore();
      Object.defineProperty(URL, "createObjectURL", {
        configurable: true,
        writable: true,
        value: originalCreate,
      });
      Object.defineProperty(URL, "revokeObjectURL", {
        configurable: true,
        writable: true,
        value: originalRevoke,
      });
    }
  });
});
