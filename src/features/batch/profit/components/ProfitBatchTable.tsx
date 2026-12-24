import React, { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeadCell,
  TableRow,
} from "flowbite-react";
import { HiInformationCircle } from "react-icons/hi";
import type {
  GrossProfitBatchDetail,
  GrossProfitOperatingWeek,
  GrossProfitReport,
} from "../types";
import type { BusinessUnitType } from "@/features/batch/types.batch";
import { formatMXN } from "@/utils/moneyNumbers";
import { formatHumanDate } from "@/utils/date.utils";
import { EggQuantityDisplay } from "@/features/batch/components/egg/EggQuantityDisplay";
import { BatchPreviewDrawer } from "@/features/batch/components/BatchPreviewDrawer";
import { formatKg, formatNumber, formatPercent } from "../utils/profitFormat";
import {
  getMermaShare,
  getSoldShare,
  type ShareBasis,
} from "../utils/profitFormulas";
import { FormulaLine, ProfitTooltip } from "./ProfitTooltip";

interface Props {
  report: GrossProfitReport;
  unitType: BusinessUnitType;
}

type TooltipAlign = "left" | "center" | "right";

interface ColumnHeaderWithTooltipProps {
  label: string;
  align?: TooltipAlign;
  testId: string;
  tooltipTitle: string;
  tooltipDesc: React.ReactNode;
}

const ColumnHeaderWithTooltip: React.FC<ColumnHeaderWithTooltipProps> = ({
  label,
  align = "center",
  testId,
  tooltipTitle,
  tooltipDesc,
}) => (
  <TableHeadCell
    className={`bg-gray-900 px-2 py-2 align-bottom text-xs whitespace-normal text-gray-200 ${
      align === "right" ? "text-right" : ""
    }`}
  >
    <ProfitTooltip
      testId={testId}
      title={tooltipTitle}
      content={tooltipDesc}
      className={`inline-flex items-center gap-1 ${
        align === "right" ? "flex-row-reverse" : ""
      }`}
    >
      <span>{label}</span>
      <HiInformationCircle className="text-[11px] text-gray-500" />
    </ProfitTooltip>
  </TableHeadCell>
);

const CellTooltip: React.FC<{
  testId: string;
  title: string;
  content: React.ReactNode;
  children: React.ReactNode;
}> = ({ testId, title, content, children }) => (
  <ProfitTooltip
    testId={testId}
    title={title}
    content={content}
    className="inline-flex items-center justify-end gap-1"
  >
    {children}
    <HiInformationCircle className="text-[11px] text-gray-500" />
  </ProfitTooltip>
);

const ShareLine: React.FC<{
  basis: ShareBasis;
  label: string;
}> = ({ basis, label }) => {
  if (basis.initial <= 0) {
    return (
      <p className="text-[10px] text-gray-400">
        {label}: sin cantidad inicial para calcular.
      </p>
    );
  }
  if (basis.usesWeight) {
    return (
      <FormulaLine>
        {label}: {formatKg(basis.value)} ÷ {formatKg(basis.initial)} ={" "}
        {formatPercent(basis.ratio)}
      </FormulaLine>
    );
  }
  if (basis.usesEggDisplay) {
    return (
      <FormulaLine>
        <span>{label}:</span>
        <EggQuantityDisplay totalPieces={basis.value} className="text-[10px]" />
        <span>÷</span>
        <EggQuantityDisplay
          totalPieces={basis.initial}
          className="text-[10px]"
        />
        <span>= {formatPercent(basis.ratio)}</span>
      </FormulaLine>
    );
  }
  return (
    <FormulaLine>
      {label}: {formatNumber(basis.value)} {basis.unitLabel} ÷{" "}
      {formatNumber(basis.initial)} {basis.unitLabel} ={" "}
      {formatPercent(basis.ratio)}
    </FormulaLine>
  );
};

const SoldCalculation: React.FC<{
  row: GrossProfitBatchDetail;
  unitType: BusinessUnitType;
}> = ({ row, unitType }) => {
  const realSold = Math.max(0, row.soldQuantity - row.allyQuantity);
  if (unitType === "EGG") {
    return (
      <>
        <p>Vendido total:</p>
        <EggQuantityDisplay
          totalPieces={row.soldQuantity}
          className="text-xs"
        />
        <FormulaLine>
          <EggQuantityDisplay totalPieces={realSold} className="text-[10px]" />
          <span>+</span>
          <EggQuantityDisplay
            totalPieces={row.allyQuantity}
            className="text-[10px]"
          />
          <span>=</span>
          <EggQuantityDisplay
            totalPieces={row.soldQuantity}
            className="text-[10px]"
          />
        </FormulaLine>
        <p className="text-[10px] text-gray-400">
          Vendido real + Vendido aliado = Vendido total
        </p>
      </>
    );
  }
  return (
    <FormulaLine>
      {formatNumber(realSold)} aves reales + {formatNumber(row.allyQuantity)}{" "}
      aves aliado = {formatNumber(row.soldQuantity)} aves vendidas
    </FormulaLine>
  );
};

const hasAlly = (row: GrossProfitBatchDetail): boolean =>
  row.allyQuantity > 0 || (row.allyWeight ?? 0) > 0;

const MermaCalculation: React.FC<{
  row: GrossProfitBatchDetail;
  unitType: BusinessUnitType;
}> = ({ row, unitType }) => {
  const basis = getMermaShare(row);
  const mermaLabel = hasAlly(row)
    ? "Participación de merma (sin aliado)"
    : "Participación de merma";
  const hasMerma =
    row.adjustedQuantity !== 0 || (row.adjustedWeight ?? 0) !== 0;
  return (
    <>
      <p>Cantidad de merma:</p>
      {unitType === "EGG" ? (
        <EggQuantityDisplay
          totalPieces={row.adjustedQuantity}
          className="text-xs"
        />
      ) : (
        <p>
          {formatNumber(row.adjustedQuantity)} aves
          {(row.adjustedWeight ?? 0) > 0
            ? ` · ${formatKg(row.adjustedWeight ?? 0)}`
            : ""}
        </p>
      )}
      {hasMerma ? (
        <>
          <ShareLine basis={basis} label={mermaLabel} />
          {basis.initial > 0 ? (
            <FormulaLine>
              {formatMXN(row.primaryCost)} × {formatPercent(basis.ratio)} ={" "}
              {formatMXN(row.mermaCost)}
            </FormulaLine>
          ) : null}
        </>
      ) : (
        <p>Sin merma registrada en esta remesa.</p>
      )}
    </>
  );
};

const PrimaryCostCalculation: React.FC<{
  row: GrossProfitBatchDetail;
}> = ({ row }) => {
  const basis = getSoldShare(row);
  const soldLabel = hasAlly(row)
    ? "Participación real vendida (sin aliado)"
    : "Participación vendida";
  return (
    <>
      <FormulaLine>
        Costo primario de la remesa: {formatMXN(row.totalPaid)} −{" "}
        {formatMXN(row.allySalesAmount)} = {formatMXN(row.primaryCost)}
      </FormulaLine>
      <ShareLine basis={basis} label={soldLabel} />
      {basis.initial > 0 ? (
        <FormulaLine>
          {formatMXN(row.primaryCost)} × {formatPercent(basis.ratio)} ={" "}
          {formatMXN(row.primarySoldCost)}
        </FormulaLine>
      ) : null}
    </>
  );
};

const InventoryCalculation: React.FC<{
  row: GrossProfitBatchDetail;
}> = ({ row }) => (
  <>
    <FormulaLine>
      Costo primario de la remesa: {formatMXN(row.primaryCost)}
    </FormulaLine>
    <FormulaLine>
      {formatMXN(row.primaryCost)} − {formatMXN(row.primarySoldCost)} −{" "}
      {formatMXN(row.mermaCost)} = {formatMXN(row.remainingInventoryValue)}
    </FormulaLine>
    <p className="text-[10px] text-gray-400">
      Costo primario de la remesa − Costo primario vendido − Merma = Inventario
      restante
    </p>
  </>
);

const SalesCalculation: React.FC<{
  row: GrossProfitBatchDetail;
}> = ({ row }) => {
  const totalRegistered = row.realSales + row.allySalesAmount;
  return (
    <>
      <FormulaLine>
        Ventas registradas: {formatMXN(totalRegistered)}
      </FormulaLine>
      <FormulaLine>Venta aliado: {formatMXN(row.allySalesAmount)}</FormulaLine>
      <FormulaLine>
        {formatMXN(totalRegistered)} − {formatMXN(row.allySalesAmount)} ={" "}
        {formatMXN(row.realSales)}
      </FormulaLine>
      <p className="text-[10px] text-gray-400">
        Ventas registradas − Venta aliado = Ventas reales
      </p>
    </>
  );
};

const TotalCostCalculation: React.FC<{
  row: GrossProfitBatchDetail;
}> = ({ row }) => (
  <>
    <FormulaLine>
      {formatMXN(row.primarySoldCost)} + {formatMXN(row.mermaCost)} +{" "}
      {formatMXN(row.operatingCost)} = {formatMXN(row.totalCost)}
    </FormulaLine>
    <p className="text-[10px] text-gray-400">
      Costo primario vendido + Merma + Costo de operación = Costo total
    </p>
  </>
);

const ProfitCalculation: React.FC<{
  row: GrossProfitBatchDetail;
}> = ({ row }) => (
  <>
    <FormulaLine>
      {formatMXN(row.realSales)} − {formatMXN(row.totalCost)} ={" "}
      {formatMXN(row.profitOrLoss)}
    </FormulaLine>
    <p className="text-[10px] text-gray-400">
      Ventas reales − Costo total = Utilidad o pérdida
    </p>
  </>
);

const formatWeekRange = (start: string | null, end: string | null) =>
  start && end
    ? `${formatHumanDate(start, "short")} – ${formatHumanDate(end, "short")}`
    : "sin semana";

const VolumeAmount: React.FC<{
  value: number;
  unitType: BusinessUnitType;
}> = ({ value, unitType }) =>
  unitType === "EGG" ? (
    <EggQuantityDisplay totalPieces={value} className="text-[10px]" />
  ) : (
    <span>{formatKg(value)}</span>
  );

const volumeRateUnit = (unitType: BusinessUnitType) =>
  unitType === "EGG" ? "pieza" : "kg";

const OperatingCostWeek: React.FC<{
  week: GrossProfitOperatingWeek;
  batchId: number;
  unitType: BusinessUnitType;
}> = ({ week, batchId, unitType }) => {
  const weekLabel = formatWeekRange(week.weekStart, week.weekEnd);
  const poolWeekLabel = formatWeekRange(week.poolWeekStart, week.poolWeekEnd);
  const rateUnit = volumeRateUnit(unitType);

  if (week.estimated) {
    return (
      <div
        data-testid={`operating-week-estimated-${batchId}`}
        className="rounded border border-amber-700 bg-amber-950/50 p-2"
      >
        <p className="font-semibold text-amber-200">
          Semana en curso · {weekLabel}{" "}
          <span className="ml-1 rounded bg-amber-900/70 px-1 text-[10px] font-bold text-amber-100 uppercase">
            Estimado
          </span>
        </p>
        {week.poolWeekStart && week.poolWeekEnd ? (
          <>
            <p className="mt-1">
              La semana aún no tiene gastos registrados. Se usa como estimado la
              última semana cerrada ({poolWeekLabel}):
            </p>
            {week.hasExpenses ? (
              <>
                <FormulaLine>
                  {formatMXN(week.poolExpenses)} ÷{" "}
                  <VolumeAmount value={week.poolVolume} unitType={unitType} />={" "}
                  {formatMXN(week.costPerUnit)} / {rateUnit}
                </FormulaLine>
                <FormulaLine>
                  {formatMXN(week.costPerUnit)} ×{" "}
                  <VolumeAmount value={week.batchVolume} unitType={unitType} />={" "}
                  {formatMXN(week.allocatedCost)}
                </FormulaLine>
              </>
            ) : (
              <p>
                La semana de referencia no tiene gastos registrados; el estimado
                es {formatMXN(week.allocatedCost)}.
              </p>
            )}
            <p className="mt-1 text-amber-300">
              Se actualizará cuando se registren los gastos de la semana en
              curso.
            </p>
          </>
        ) : (
          <p>
            No hay una semana cerrada con ventas reales para estimar el costo de
            esta semana; por ahora es {formatMXN(week.allocatedCost)}.
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      data-testid={`operating-week-closed-${batchId}-${week.weekStart}`}
      className="rounded border border-gray-800 bg-gray-900/40 p-2"
    >
      <p className="font-semibold text-gray-300">Semana {weekLabel}</p>
      {!week.hasExpenses ? (
        <p className="mt-1">
          Sin gastos de operación registrados en la semana. Costo asignado:{" "}
          {formatMXN(week.allocatedCost)}.
        </p>
      ) : week.driver === "SALES" ? (
        <>
          <p className="mt-1">
            La semana no tiene volumen registrado; el gasto se reparte por
            ventas reales:
          </p>
          <FormulaLine>
            {formatMXN(week.poolExpenses)} ÷ {formatMXN(week.poolSales)} ={" "}
            {formatMXN(week.costPerUnit)}
          </FormulaLine>
          <FormulaLine>
            {formatMXN(week.costPerUnit)} × {formatMXN(week.batchSales)} ={" "}
            {formatMXN(week.allocatedCost)}
          </FormulaLine>
        </>
      ) : (
        <>
          <FormulaLine>
            {formatMXN(week.poolExpenses)} ÷{" "}
            <VolumeAmount value={week.poolVolume} unitType={unitType} />={" "}
            {formatMXN(week.costPerUnit)} / {rateUnit}
          </FormulaLine>
          <FormulaLine>
            {formatMXN(week.costPerUnit)} ×{" "}
            <VolumeAmount value={week.batchVolume} unitType={unitType} />={" "}
            {formatMXN(week.allocatedCost)}
          </FormulaLine>
        </>
      )}
    </div>
  );
};

const OperatingCostCalculation: React.FC<{
  row: GrossProfitBatchDetail;
  unitType: BusinessUnitType;
}> = ({ row, unitType }) => {
  if (row.operatingCostWeeks.length === 0) {
    return (
      <p>
        Esta remesa no tiene ventas reales, por lo que su costo de operación es{" "}
        {formatMXN(row.operatingCost)}.
      </p>
    );
  }
  return (
    <>
      <p>
        Los gastos de operación de cada semana se reparten entre el volumen real
        vendido esa semana (piezas de huevo o kg en pollo vivo) y a la remesa le
        toca según lo que vendió en esa semana.
      </p>
      {row.operatingCostWeeks.map((week) => (
        <OperatingCostWeek
          key={week.weekStart}
          week={week}
          batchId={row.batchId}
          unitType={unitType}
        />
      ))}
      <FormulaLine>
        Costo de operación total: {formatMXN(row.operatingCost)}
      </FormulaLine>
    </>
  );
};

export const ProfitBatchTable: React.FC<Props> = ({ report, unitType }) => {
  const [previewBatchId, setPreviewBatchId] = useState<number | null>(null);
  const details = report.batchDetails;

  if (details.length === 0) {
    return (
      <div className="rounded-lg border border-gray-700 bg-gray-800 p-6">
        <p className="text-center text-sm text-gray-400">
          No hay remesas creadas en este periodo.
        </p>
      </div>
    );
  }

  const first = details[0];

  return (
    <>
      <div className="overflow-x-auto rounded-lg border border-gray-700 bg-gray-800">
        <Table striped className="table-fixed">
          <TableHead>
            <TableRow>
              <ColumnHeaderWithTooltip
                label="Remesa"
                align="left"
                testId="header-remesa"
                tooltipTitle="Folio y fecha de entrada de la remesa"
                tooltipDesc={
                  <>
                    <p>Identificador único de la remesa en el sistema.</p>
                    <p className="mt-1">
                      Fecha en que la remesa fue registrada. El rango de fechas
                      filtra las remesas por esta fecha.
                    </p>
                  </>
                }
              />
              <ColumnHeaderWithTooltip
                label="Vendido"
                align="right"
                testId="header-vendido"
                tooltipTitle="Unidades vendidas de la remesa"
                tooltipDesc={
                  <>
                    <p>
                      Cantidad total de piezas o aves vendidas de esta remesa,
                      incluye las vendidas al aliado. Se consideran todas las
                      ventas de la remesa, sin importar la fecha.
                    </p>
                    <p className="mt-1 font-semibold text-gray-400">
                      Ejemplo real (remesa #{first.batchId}):
                    </p>
                    <SoldCalculation row={first} unitType={unitType} />
                  </>
                }
              />
              <ColumnHeaderWithTooltip
                label="Merma"
                align="right"
                testId="header-merma"
                tooltipTitle="Merma total de la remesa"
                tooltipDesc={
                  <>
                    <p>
                      Costo de todas las piezas o aves dadas de baja de esta
                      remesa (merma natural, producto dañado, consumo interno u
                      otro), valuado con el mismo costo primario por unidad.
                    </p>
                    <p className="mt-1 font-semibold text-gray-400">
                      Ejemplo real (remesa #{first.batchId}):
                    </p>
                    <MermaCalculation row={first} unitType={unitType} />
                  </>
                }
              />
              <ColumnHeaderWithTooltip
                label="Costo primario"
                align="right"
                testId="header-costo-primario"
                tooltipTitle="Costo primario de lo vendido"
                tooltipDesc={
                  <>
                    <p>
                      Costo de las unidades vendidas de la remesa usando el
                      costo primario de la remesa: lo pagado menos la venta del
                      aliado.
                    </p>
                    <p className="mt-1 font-semibold text-gray-400">
                      Ejemplo real (remesa #{first.batchId}):
                    </p>
                    <PrimaryCostCalculation row={first} />
                  </>
                }
              />
              <ColumnHeaderWithTooltip
                label="Inventario restante"
                align="right"
                testId="header-inventario-restante"
                tooltipTitle="Inventario restante de la remesa"
                tooltipDesc={
                  <>
                    <p>
                      Valor de las piezas o aves que aún quedan en inventario de
                      esta remesa, valuadas al mismo costo primario por unidad.
                      No se resta en Utilidad o pérdida.
                    </p>
                    <p className="mt-1 font-semibold text-gray-400">
                      Ejemplo real (remesa #{first.batchId}):
                    </p>
                    <InventoryCalculation row={first} />
                  </>
                }
              />
              <ColumnHeaderWithTooltip
                label="Costo de operación"
                align="right"
                testId="header-costo-operacion"
                tooltipTitle="Costo de operación de la remesa"
                tooltipDesc={
                  <>
                    <p>
                      Cada remesa recibe su parte de los gastos de operación de
                      cada semana en que vendió: gastos de la semana ÷ volumen
                      real vendido en esa semana (piezas de huevo o kg en pollo
                      vivo) × volumen vendido de la remesa en esa semana.
                    </p>
                    <p className="mt-1">
                      La semana en curso todavía no tiene gastos registrados: se
                      estima con el costo por pieza/kg de la última semana
                      cerrada con ventas y se marca con “Est.” en la tabla.
                    </p>
                    <p className="mt-1 font-semibold text-gray-400">
                      Ejemplo real (remesa #{first.batchId}):
                    </p>
                    <OperatingCostCalculation row={first} unitType={unitType} />
                  </>
                }
              />
              <ColumnHeaderWithTooltip
                label="Ventas"
                align="right"
                testId="header-ventas"
                tooltipTitle="Ventas reales de la remesa"
                tooltipDesc={
                  <>
                    <p>
                      Monto de las ventas registradas de esta remesa, excluyendo
                      la venta del aliado.
                    </p>
                    <p className="mt-1 font-semibold text-gray-400">
                      Ejemplo real (remesa #{first.batchId}):
                    </p>
                    <SalesCalculation row={first} />
                  </>
                }
              />
              <ColumnHeaderWithTooltip
                label="Costo total"
                align="right"
                testId="header-costo-total"
                tooltipTitle="Costo total de la remesa"
                tooltipDesc={
                  <>
                    <p>
                      Suma del costo primario de lo vendido, la merma y el costo
                      de operación.
                    </p>
                    <p className="mt-1 font-semibold text-gray-400">
                      Ejemplo real (remesa #{first.batchId}):
                    </p>
                    <TotalCostCalculation row={first} />
                  </>
                }
              />
              <ColumnHeaderWithTooltip
                label="Utilidad o pérdida"
                align="right"
                testId="header-utilidad-perdida"
                tooltipTitle="Utilidad o pérdida de la remesa"
                tooltipDesc={
                  <>
                    <p>
                      Ventas reales de la remesa menos su costo total. Se pinta
                      verde si es positiva y roja si es negativa.
                    </p>
                    <p className="mt-1 font-semibold text-gray-400">
                      Ejemplo real (remesa #{first.batchId}):
                    </p>
                    <ProfitCalculation row={first} />
                  </>
                }
              />
            </TableRow>
          </TableHead>
          <TableBody className="divide-y">
            {details.map((row) => {
              const profitClass =
                row.profitOrLoss >= 0 ? "text-emerald-300" : "text-rose-300";
              return (
                <TableRow
                  key={row.batchId}
                  className="bg-gray-800 text-white hover:bg-gray-700"
                >
                  <TableCell className="px-2 py-2 align-middle text-xs font-medium break-words text-white">
                    <div className="flex flex-col items-start leading-tight">
                      <button
                        onClick={() => setPreviewBatchId(row.batchId)}
                        className="text-blue-400 hover:text-blue-300 hover:underline"
                      >
                        #{row.batchId}
                      </button>
                      <span className="sr-only">Fecha de entrada:</span>
                      <span className="text-[11px] font-normal text-gray-400">
                        {formatHumanDate(row.entryDate, "short")}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="px-2 py-2 text-right align-middle text-xs break-words">
                    <ProfitTooltip
                      testId={`sold-info-${row.batchId}`}
                      title="Unidades vendidas de la remesa"
                      content={
                        <SoldCalculation row={row} unitType={unitType} />
                      }
                      className="inline-flex items-center justify-end gap-1"
                    >
                      {unitType === "EGG" ? (
                        <EggQuantityDisplay
                          totalPieces={row.soldQuantity}
                          className="flex-wrap justify-end text-xs"
                        />
                      ) : (
                        <span className="text-gray-300">
                          {formatNumber(row.soldQuantity)}{" "}
                          <span className="text-xs text-gray-500">aves</span>
                        </span>
                      )}
                      <HiInformationCircle className="text-[11px] text-gray-500" />
                    </ProfitTooltip>
                  </TableCell>
                  <TableCell className="px-2 py-2 text-right align-middle text-xs break-words">
                    <CellTooltip
                      testId={`merma-info-${row.batchId}`}
                      title="Merma total de la remesa"
                      content={
                        <MermaCalculation row={row} unitType={unitType} />
                      }
                    >
                      <span className="text-rose-300">
                        {formatMXN(row.mermaCost)}
                      </span>
                    </CellTooltip>
                  </TableCell>
                  <TableCell className="px-2 py-2 text-right align-middle text-xs break-words">
                    <CellTooltip
                      testId={`primary-cost-info-${row.batchId}`}
                      title="Costo primario de lo vendido"
                      content={<PrimaryCostCalculation row={row} />}
                    >
                      <span className="text-orange-300">
                        {formatMXN(row.primarySoldCost)}
                      </span>
                    </CellTooltip>
                  </TableCell>
                  <TableCell className="px-2 py-2 text-right align-middle text-xs break-words">
                    <CellTooltip
                      testId={`remaining-info-${row.batchId}`}
                      title="Inventario restante de la remesa"
                      content={<InventoryCalculation row={row} />}
                    >
                      <span className="text-sky-300">
                        {formatMXN(row.remainingInventoryValue)}
                      </span>
                    </CellTooltip>
                  </TableCell>
                  <TableCell className="px-2 py-2 text-right align-middle text-xs break-words">
                    <CellTooltip
                      testId={`operating-cost-info-${row.batchId}`}
                      title="Cálculo del costo de operación"
                      content={
                        <OperatingCostCalculation
                          row={row}
                          unitType={unitType}
                        />
                      }
                    >
                      <span className="inline-flex items-center justify-end gap-0.5 text-amber-300">
                        {formatMXN(row.operatingCost)}
                        {row.operatingCostWeeks.some(
                          (week) => week.estimated,
                        ) ? (
                          <span
                            data-testid={`operating-cost-estimated-marker-${row.batchId}`}
                            aria-label="Incluye costo de operación estimado de la semana en curso"
                            className="inline-flex h-4 min-w-4 items-center justify-center rounded border border-amber-500/70 bg-amber-900/60 px-1 text-[9px] leading-none font-bold text-amber-200 uppercase"
                          >
                            Est.
                          </span>
                        ) : null}
                      </span>
                    </CellTooltip>
                  </TableCell>
                  <TableCell className="px-2 py-2 text-right align-middle text-xs break-words">
                    <CellTooltip
                      testId={`ally-info-${row.batchId}`}
                      title="Venta aliado ignorada"
                      content={
                        <>
                          <p>Se excluye de las Ventas de esta remesa.</p>
                          <SalesCalculation row={row} />
                          <p>
                            Monto ignorado: {formatMXN(row.allySalesAmount)}
                          </p>
                          {unitType === "EGG" ? (
                            <EggQuantityDisplay
                              totalPieces={row.allyQuantity}
                              className="text-xs"
                            />
                          ) : (
                            <>
                              <p>{formatNumber(row.allyQuantity)} aves</p>
                              {(row.allyWeight ?? 0) > 0 ? (
                                <p>
                                  Peso aliado: {formatKg(row.allyWeight ?? 0)}
                                </p>
                              ) : null}
                            </>
                          )}
                        </>
                      }
                    >
                      <span className="text-green-300">
                        {formatMXN(row.realSales)}
                      </span>
                    </CellTooltip>
                  </TableCell>
                  <TableCell className="px-2 py-2 text-right align-middle text-xs break-words">
                    <CellTooltip
                      testId={`total-cost-info-${row.batchId}`}
                      title="Costo total de la remesa"
                      content={<TotalCostCalculation row={row} />}
                    >
                      <span className="text-gray-200">
                        {formatMXN(row.totalCost)}
                      </span>
                    </CellTooltip>
                  </TableCell>
                  <TableCell className="px-2 py-2 text-right align-middle text-xs break-words">
                    <CellTooltip
                      testId={`profit-info-${row.batchId}`}
                      title="Utilidad o pérdida de la remesa"
                      content={<ProfitCalculation row={row} />}
                    >
                      <span className={`font-semibold ${profitClass}`}>
                        {formatMXN(row.profitOrLoss)}
                      </span>
                    </CellTooltip>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      <BatchPreviewDrawer
        open={previewBatchId != null}
        onClose={() => setPreviewBatchId(null)}
        batchId={previewBatchId}
        unitType={unitType}
      />
    </>
  );
};
