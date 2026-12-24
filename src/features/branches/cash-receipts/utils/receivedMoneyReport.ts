import { addDays, startOfDay } from "date-fns";
import type { Cell, Workbook, Worksheet } from "exceljs";
import type { DateRange } from "@/utils/dateRangePresets";
import { formatMXN } from "@/utils/moneyNumbers";
import type { ReceivedMoneyReport } from "../types";

const HEADER_FILL = "FF146082";
const STRIPE_FILL = "FFC1E5F6";
const WHITE_FILL = "FFFFFFFF";
const BORDER_COLOR = "FF9CC9DD";
const TEXT_COLOR = "FF1F2937";
const MUTED_TEXT = "FF475569";
const CURRENCY_FORMAT = '"$" #,##0.00;-"$" #,##0.00;"$" -';

const thinBorder = {
  top: { style: "thin" as const, color: { argb: BORDER_COLOR } },
  left: { style: "thin" as const, color: { argb: BORDER_COLOR } },
  bottom: { style: "thin" as const, color: { argb: BORDER_COLOR } },
  right: { style: "thin" as const, color: { argb: BORDER_COLOR } },
};

const fill = (argb: string) => ({
  type: "pattern" as const,
  pattern: "solid" as const,
  fgColor: { argb },
});

const styleHeaderRow = (sheet: Worksheet, columnCount: number) => {
  const row = sheet.getRow(1);
  row.height = 26;
  for (let column = 1; column <= columnCount; column += 1) {
    const cell = row.getCell(column);
    cell.fill = fill(HEADER_FILL);
    cell.font = {
      name: "Arial",
      size: 11,
      bold: true,
      color: { argb: "FFFFFFFF" },
    };
    cell.alignment = { vertical: "middle", horizontal: "left" };
    cell.border = thinBorder;
  }
};

const styleCurrencyCell = (cell: Cell) => {
  cell.numFmt = CURRENCY_FORMAT;
  cell.alignment = { vertical: "middle", horizontal: "right" };
};

const styleTableRow = (
  sheet: Worksheet,
  rowNumber: number,
  columnCount: number,
  stripe: boolean,
) => {
  const row = sheet.getRow(rowNumber);
  row.height = 20;
  for (let column = 1; column <= columnCount; column += 1) {
    const cell = row.getCell(column);
    cell.fill = fill(stripe ? STRIPE_FILL : WHITE_FILL);
    cell.font = {
      name: "Arial",
      size: 11,
      color: { argb: TEXT_COLOR },
    };
    cell.border = thinBorder;
    cell.alignment = { vertical: "middle", horizontal: "left" };
  }
};

const styleTotalRow = (
  sheet: Worksheet,
  rowNumber: number,
  columnCount: number,
) => {
  const row = sheet.getRow(rowNumber);
  row.height = 22;
  for (let column = 1; column <= columnCount; column += 1) {
    const cell = row.getCell(column);
    cell.fill = fill(WHITE_FILL);
    cell.font = {
      name: "Arial",
      size: 11,
      bold: true,
      color: { argb: TEXT_COLOR },
    };
    cell.border = {
      ...thinBorder,
      top: {
        style: "double",
        color: { argb: BORDER_COLOR },
      },
    };
    cell.alignment = { vertical: "middle", horizontal: "left" };
  }
};

const addNotes = (
  sheet: Worksheet,
  startRow: number,
  columnCount: number,
  widths: number[],
  notes: string[],
) => {
  const totalWidth = widths.reduce((sum, width) => sum + width, 0);
  notes.forEach((note, index) => {
    const rowNumber = startRow + index;
    sheet.mergeCells(rowNumber, 1, rowNumber, columnCount);
    const cell = sheet.getCell(rowNumber, 1);
    cell.value = note;
    cell.font = {
      name: "Arial",
      size: 9,
      italic: true,
      color: { argb: MUTED_TEXT },
    };
    cell.alignment = { vertical: "top", horizontal: "left", wrapText: true };
    const estimatedLines = Math.max(
      1,
      Math.ceil(note.length / Math.max(totalWidth * 1.05, 20)),
    );
    sheet.getRow(rowNumber).height = Math.max(15, estimatedLines * 14);
  });
};

const applyPrintSetup = (
  sheet: Worksheet,
  lastColumn: string,
  lastRow: number,
) => {
  sheet.pageSetup = {
    orientation: "landscape",
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    printArea: `A1:${lastColumn}${lastRow}`,
    printTitlesRow: "1:1",
    margins: {
      left: 0.3,
      right: 0.3,
      top: 0.4,
      bottom: 0.4,
      header: 0.2,
      footer: 0.2,
    },
  };
};

export const defaultReceivedMoneyRange = (
  now: Date = new Date(),
): DateRange => {
  const end = startOfDay(addDays(now, -1));
  return { start: addDays(end, -6), end };
};

export const receivedMoneyUnitKey = (unit: {
  businessUnitId: number | null;
  businessUnitName: string;
}): string =>
  unit.businessUnitId != null
    ? `id:${unit.businessUnitId}`
    : `name:${unit.businessUnitName.trim().toLowerCase()}`;

export const formatReportDate = (isoDate: string): string => {
  const [year, month, day] = isoDate.split("-");
  if (!year || !month || !day) return isoDate;
  return `${day}/${month}/${year}`;
};

export const receivedMoneyFileName = (
  report: Pick<ReceivedMoneyReport, "from" | "to" | "excludeChicken">,
): string => {
  const prefix = report.excludeChicken
    ? "dinero-recibido-sin-pollo"
    : "dinero-recibido";
  return `${prefix}-${report.from}_${report.to}.xlsx`;
};

const buildMainSheet = (workbook: Workbook, report: ReceivedMoneyReport) => {
  const columns = report.businessUnits;
  const totalsByKey = new Map(
    report.totalsByBusinessUnit.map((total) => [
      receivedMoneyUnitKey(total),
      total.receivedCash,
    ]),
  );
  const sheetName = report.excludeChicken
    ? "Dinero recibido sin pollo"
    : "Dinero recibido";
  const sheet = workbook.addWorksheet(sheetName);
  const columnCount = columns.length + 5;
  const widths = [22, ...columns.map(() => 15), 16, 14, 14, 28];
  sheet.columns = widths.map((width) => ({ width }));

  const headerRow = sheet.getRow(1);
  headerRow.values = [
    "SUCURSAL",
    ...columns.map((unit) => unit.businessUnitName.toUpperCase()),
    "TOTAL RECIBIDO",
    "CUENTAS DESDE",
    "CUENTAS HASTA",
    "RECIBIDO EL",
  ];
  styleHeaderRow(sheet, columnCount);

  report.rows.forEach((row, index) => {
    const rowNumber = index + 2;
    const amountsByKey = new Map(
      row.amounts.map((amount) => [
        receivedMoneyUnitKey(amount),
        amount.receivedCash,
      ]),
    );
    const values = [
      row.branchName,
      ...columns.map(
        (unit) => amountsByKey.get(receivedMoneyUnitKey(unit)) ?? null,
      ),
      row.receivedTotal,
      formatReportDate(row.periodStart),
      formatReportDate(row.periodEnd),
      row.receivedDates.map(formatReportDate).join(", "),
    ];
    const tableRow = sheet.getRow(rowNumber);
    tableRow.values = values;
    styleTableRow(sheet, rowNumber, columnCount, index % 2 === 1);
    for (let column = 2; column <= columns.length + 2; column += 1) {
      styleCurrencyCell(tableRow.getCell(column));
    }
    tableRow.getCell(columns.length + 3).alignment = {
      vertical: "middle",
      horizontal: "center",
    };
    tableRow.getCell(columns.length + 4).alignment = {
      vertical: "middle",
      horizontal: "center",
    };
    tableRow.getCell(columns.length + 5).alignment = {
      vertical: "middle",
      horizontal: "left",
    };
  });

  const totalRowNumber = report.rows.length + 2;
  const totalRow = sheet.getRow(totalRowNumber);
  totalRow.values = [
    "Total",
    ...columns.map((unit) => totalsByKey.get(receivedMoneyUnitKey(unit)) ?? 0),
    report.totalReceived,
    null,
    null,
    null,
  ];
  styleTotalRow(sheet, totalRowNumber, columnCount);
  for (let column = 2; column <= columns.length + 2; column += 1) {
    styleCurrencyCell(totalRow.getCell(column));
  }

  const notes = [
    `Filtrado por fecha de recepción: ${formatReportDate(report.from)} al ${formatReportDate(report.to)}.`,
    "Una fila por sucursal: si hay varias recepciones en el rango, los montos se suman y el periodo y las fechas se combinan.",
    "Las celdas vacías indican recepciones sin desglose o desglose parcial por unidad de negocio; su monto está incluido en Total recibido.",
  ];
  if (report.excludeChicken) {
    notes.push(
      "Reporte sin pollo: se excluye la columna POLLO y su monto del total.",
    );
  }
  const hasOmittedSheet = (report.omittedReceipts ?? []).length > 0;
  if (report.omittedNoBreakdownReceipts > 0) {
    notes.push(
      hasOmittedSheet
        ? `Se omitieron ${report.omittedNoBreakdownReceipts} recepción(es) en este reporte sin pollo (${formatMXN(report.omittedNoBreakdownTotal)} recibidos) porque se registraron sin desglose por unidad de negocio y su periodo incluye pollo. El detalle está en la hoja "Omitidas sin desglose".`
        : `Se omitieron ${report.omittedNoBreakdownReceipts} recepción(es) sin desglose que incluyen pollo (${formatMXN(report.omittedNoBreakdownTotal)} recibidos) porque no se puede separar el monto de pollo.`,
    );
  }
  const lastColumn = sheet.getColumn(columnCount).letter;
  const firstNoteRow = totalRowNumber + 2;
  addNotes(sheet, firstNoteRow, columnCount, widths, notes);
  const lastRow = firstNoteRow + notes.length - 1;

  if (report.rows.length > 0) {
    sheet.autoFilter = `A1:${lastColumn}${totalRowNumber - 1}`;
  }
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  applyPrintSetup(sheet, lastColumn, lastRow);
};

const buildOmittedSheet = (workbook: Workbook, report: ReceivedMoneyReport) => {
  const omitted = report.omittedReceipts ?? [];
  if (omitted.length === 0) return;
  const sheet = workbook.addWorksheet("Omitidas sin desglose");
  const columnCount = 5;
  const widths = [22, 14, 14, 14, 16];
  sheet.columns = widths.map((width) => ({ width }));

  sheet.getRow(1).values = [
    "SUCURSAL",
    "CUENTAS DESDE",
    "CUENTAS HASTA",
    "RECIBIDO EL",
    "TOTAL RECIBIDO",
  ];
  styleHeaderRow(sheet, columnCount);

  omitted.forEach((receipt, index) => {
    const rowNumber = index + 2;
    const row = sheet.getRow(rowNumber);
    row.values = [
      receipt.branchName,
      formatReportDate(receipt.periodStart),
      formatReportDate(receipt.periodEnd),
      formatReportDate(receipt.receivedDate),
      receipt.receivedTotal,
    ];
    styleTableRow(sheet, rowNumber, columnCount, index % 2 === 1);
    styleCurrencyCell(row.getCell(5));
  });

  const note = [
    "Estas recepciones se registraron solo con el monto total, sin dividirlo por unidad de negocio, y su periodo incluye Pollo en el esperado. Por eso se omiten en el reporte sin pollo: no se puede separar cuánto corresponde a Pollo y cuánto a las demás unidades. Total recibido es el monto total de cada recepción, no solo el de Pollo.",
  ];
  const lastColumn = sheet.getColumn(columnCount).letter;
  addNotes(sheet, omitted.length + 3, columnCount, widths, note);
  sheet.autoFilter = `A1:${lastColumn}${omitted.length + 1}`;
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  applyPrintSetup(sheet, lastColumn, omitted.length + 3);
};

export const buildReceivedMoneyReportWorkbook = async (
  report: ReceivedMoneyReport,
): Promise<Workbook> => {
  const ExcelJS = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Ocosur";
  workbook.created = new Date();
  buildMainSheet(workbook, report);
  buildOmittedSheet(workbook, report);
  return workbook;
};

export const exportReceivedMoneyReport = async (
  report: ReceivedMoneyReport,
): Promise<void> => {
  const workbook = await buildReceivedMoneyReportWorkbook(report);
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = receivedMoneyFileName(report);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
};
