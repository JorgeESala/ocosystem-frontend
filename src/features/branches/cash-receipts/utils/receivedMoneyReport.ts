import { addDays, startOfDay } from "date-fns";
import * as XLSX from "xlsx";
import {
  appendSheet,
  type SheetSpec,
} from "@/features/branches/reports/utils/reportExcel";
import type { DateRange } from "@/utils/dateRangePresets";
import { formatMXN } from "@/utils/moneyNumbers";
import type { ReceivedMoneyReport } from "../types";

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

export const receivedMoneyOmittedSheet = (
  report: Pick<ReceivedMoneyReport, "omittedReceipts">,
): SheetSpec | null => {
  const omitted = report.omittedReceipts ?? [];
  if (omitted.length === 0) return null;
  return {
    name: "Omitidas sin desglose",
    rows: [
      [
        "Sucursal",
        "Cuentas desde",
        "Cuentas hasta",
        "Recibido el",
        "Total recibido",
      ],
      ...omitted.map((receipt) => [
        receipt.branchName,
        formatReportDate(receipt.periodStart),
        formatReportDate(receipt.periodEnd),
        formatReportDate(receipt.receivedDate),
        receipt.receivedTotal,
      ]),
      [],
      [
        "Estas recepciones se registraron solo con el monto total, sin dividirlo por unidad de negocio, y su periodo incluye Pollo en el esperado. Por eso se omiten en el reporte sin pollo: no se puede separar cuánto corresponde a Pollo y cuánto a las demás unidades. Total recibido es el monto total de cada recepción, no solo el de Pollo.",
      ],
    ],
    cols: [{ wch: 22 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 16 }],
  };
};

export const receivedMoneySheet = (report: ReceivedMoneyReport): SheetSpec => {
  const columns = report.businessUnits;
  const totalsByKey = new Map(
    report.totalsByBusinessUnit.map((total) => [
      receivedMoneyUnitKey(total),
      total.receivedCash,
    ]),
  );
  const rows: (string | number)[][] = [
    [
      "Sucursal",
      ...columns.map((unit) => unit.businessUnitName),
      "Total recibido",
      "Cuentas desde",
      "Cuentas hasta",
      "Recibido el",
    ],
    ...report.rows.map((row) => {
      const amountsByKey = new Map(
        row.amounts.map((amount) => [
          receivedMoneyUnitKey(amount),
          amount.receivedCash,
        ]),
      );
      return [
        row.branchName,
        ...columns.map(
          (unit) => amountsByKey.get(receivedMoneyUnitKey(unit)) ?? "",
        ),
        row.receivedTotal,
        formatReportDate(row.periodStart),
        formatReportDate(row.periodEnd),
        row.receivedDates.map(formatReportDate).join(", "),
      ];
    }),
    [
      "Total",
      ...columns.map(
        (unit) => totalsByKey.get(receivedMoneyUnitKey(unit)) ?? 0,
      ),
      report.totalReceived,
      "",
      "",
      "",
    ],
    [],
    [
      `Filtrado por fecha de recepción: ${formatReportDate(report.from)} al ${formatReportDate(report.to)}.`,
    ],
    [
      "Una fila por sucursal: si hay varias recepciones en el rango, los montos se suman y el periodo y las fechas se combinan.",
    ],
    [
      "Las celdas vacías indican recepciones sin desglose o desglose parcial por unidad de negocio; su monto está incluido en Total recibido.",
    ],
  ];
  if (report.excludeChicken) {
    rows.push([
      "Reporte sin pollo: se excluye la columna POLLO y su monto del total.",
    ]);
  }
  const omittedDetails = receivedMoneyOmittedSheet(report);
  if (report.omittedNoBreakdownReceipts > 0) {
    if (omittedDetails) {
      rows.push([
        `Se omitieron ${report.omittedNoBreakdownReceipts} recepción(es) en este reporte sin pollo (${formatMXN(report.omittedNoBreakdownTotal)} recibidos) porque se registraron sin desglose por unidad de negocio y su periodo incluye pollo. El detalle está en la hoja "${omittedDetails.name}".`,
      ]);
    } else {
      rows.push([
        `Se omitieron ${report.omittedNoBreakdownReceipts} recepción(es) sin desglose que incluyen pollo (${formatMXN(report.omittedNoBreakdownTotal)} recibidos) porque no se puede separar el monto de pollo.`,
      ]);
    }
  }
  return {
    name: report.excludeChicken
      ? "Dinero recibido sin pollo"
      : "Dinero recibido",
    rows,
    cols: [
      { wch: 22 },
      ...columns.map(() => ({ wch: 15 })),
      { wch: 16 },
      { wch: 14 },
      { wch: 14 },
      { wch: 28 },
    ],
  };
};

export const exportReceivedMoneyReport = (
  report: ReceivedMoneyReport,
): void => {
  const workbook = XLSX.utils.book_new();
  appendSheet(workbook, receivedMoneySheet(report));
  const omittedSheet = receivedMoneyOmittedSheet(report);
  if (omittedSheet) appendSheet(workbook, omittedSheet);
  XLSX.writeFile(workbook, receivedMoneyFileName(report));
};
