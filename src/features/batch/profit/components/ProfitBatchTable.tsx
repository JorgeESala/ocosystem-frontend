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
import type { GrossProfitReport } from "../types";
import type { BusinessUnitType } from "@/features/batch/types.batch";
import { formatMXN } from "@/utils/moneyNumbers";
import { formatHumanDate } from "@/utils/date.utils";
import { EggQuantityDisplay } from "@/features/batch/components/egg/EggQuantityDisplay";
import { BatchPreviewDrawer } from "@/features/batch/components/BatchPreviewDrawer";
import { formatPercent } from "../utils/profitFormat";

interface Props {
  report: GrossProfitReport;
  unitType: BusinessUnitType;
}

const formatNumber = (value: number) =>
  new Intl.NumberFormat("es-MX", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);

type TooltipAlign = "left" | "center" | "right";

interface ColumnHeaderWithTooltipProps {
  label: string;
  align?: TooltipAlign;
  tooltipTitle: string;
  tooltipDesc: React.ReactNode;
}

const alignmentClasses: Record<TooltipAlign, string> = {
  left: "left-0",
  center: "left-1/2 -translate-x-1/2",
  right: "right-0",
};

const ColumnHeaderWithTooltip: React.FC<ColumnHeaderWithTooltipProps> = ({
  label,
  align = "center",
  tooltipTitle,
  tooltipDesc,
}) => (
  <TableHeadCell
    className={`bg-gray-900 text-gray-200 ${
      align === "right" ? "text-right" : ""
    }`}
  >
    <div
      className={`group relative inline-flex items-center gap-1 ${
        align === "right" ? "flex-row-reverse" : ""
      }`}
    >
      <span>{label}</span>
      <HiInformationCircle className="text-[11px] text-gray-500 transition-colors group-hover:text-blue-400" />
      <div
        className={`absolute top-full z-50 mt-1 hidden w-72 rounded-lg border border-gray-800 bg-gray-950 p-3 text-left text-[11px] leading-relaxed font-normal text-gray-300 normal-case shadow-xl group-hover:block ${alignmentClasses[align]}`}
      >
        <p className="mb-1 border-b border-gray-800 pb-1 font-semibold text-white">
          {tooltipTitle}
        </p>
        <div className="space-y-1.5">{tooltipDesc}</div>
      </div>
    </div>
  </TableHeadCell>
);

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
  const periodLabel = `${formatHumanDate(report.previousPeriodStart, "short")} – ${formatHumanDate(report.previousPeriodEnd, "short")}`;
  const firstTotalRegisteredSales = first.realSales + first.allySalesAmount;

  return (
    <>
      <div className="overflow-x-auto rounded-lg border border-gray-700 bg-gray-800">
        <Table striped>
          <TableHead>
            <TableRow>
              <ColumnHeaderWithTooltip
                label="Remesa"
                align="left"
                tooltipTitle="ID de remesa"
                tooltipDesc={
                  <p>Identificador único de la remesa en el sistema.</p>
                }
              />
              <ColumnHeaderWithTooltip
                label="CEDIS"
                align="center"
                tooltipTitle="Centro de distribución"
                tooltipDesc={
                  <p>
                    Almacén o CEDIS que recibió originalmente la remesa al
                    momento de su entrada.
                  </p>
                }
              />
              <ColumnHeaderWithTooltip
                label="Entrada"
                align="center"
                tooltipTitle="Fecha de creación de la remesa"
                tooltipDesc={
                  <p>
                    Fecha en que la remesa fue registrada en el sistema. El
                    rango de fechas filtra las remesas por esta fecha.
                  </p>
                }
              />
              <ColumnHeaderWithTooltip
                label="Vendido"
                align="right"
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
                    {unitType === "EGG" ? (
                      <div className="rounded bg-gray-900 px-1 py-0.5">
                        <EggQuantityDisplay
                          totalPieces={first.soldQuantity}
                          className="text-xs"
                        />
                      </div>
                    ) : (
                      <p className="rounded bg-gray-900 px-1 py-0.5 font-mono text-[10px] text-blue-400">
                        {formatNumber(first.soldQuantity)} aves
                      </p>
                    )}
                  </>
                }
              />
              <ColumnHeaderWithTooltip
                label="Merma"
                align="right"
                tooltipTitle="Merma total de la remesa"
                tooltipDesc={
                  <p>
                    Costo de todas las piezas o aves dadas de baja de esta
                    remesa (merma natural, producto dañado, consumo interno u
                    otro), valuado con el mismo costo primario por unidad. Pasa
                    el cursor sobre el monto para ver la cantidad en unidades.
                  </p>
                }
              />
              <ColumnHeaderWithTooltip
                label="Costo primario"
                align="right"
                tooltipTitle="Costo primario de lo vendido"
                tooltipDesc={
                  <>
                    <p>
                      Costo de las unidades vendidas de la remesa usando el
                      costo primario de la remesa: lo pagado menos la venta del
                      aliado.
                    </p>
                    <p className="mt-1 font-semibold text-gray-400">Fórmula:</p>
                    <p className="rounded bg-gray-900 px-1 py-0.5 font-mono text-[10px] text-blue-400">
                      costoPrimarioRemesa × proporción vendida
                    </p>
                    <p className="mt-1 font-semibold text-gray-400">
                      Ejemplo real (remesa #{first.batchId}):
                    </p>
                    <p className="rounded bg-gray-900 px-1 py-0.5 font-mono text-[10px] text-blue-400">
                      Costo primario de la remesa: {formatMXN(first.totalPaid)}{" "}
                      − {formatMXN(first.allySalesAmount)} ={" "}
                      {formatMXN(first.primaryCost)}
                    </p>
                    <p className="rounded bg-gray-900 px-1 py-0.5 font-mono text-[10px] text-blue-400">
                      {formatMXN(first.primaryCost)} × proporción vendida ={" "}
                      {formatMXN(first.primarySoldCost)}
                    </p>
                  </>
                }
              />
              <ColumnHeaderWithTooltip
                label="Inventario restante"
                align="right"
                tooltipTitle="Inventario restante de la remesa"
                tooltipDesc={
                  <>
                    <p>
                      Valor de las piezas o aves que aún quedan en inventario de
                      esta remesa, valuadas al mismo costo primario por unidad.
                      No se resta en Utilidad o pérdida.
                    </p>
                    <p className="mt-1 font-semibold text-gray-400">
                      Conciliación del costo primario:
                    </p>
                    <p className="rounded bg-gray-900 px-1 py-0.5 font-mono text-[10px] text-blue-400">
                      {formatMXN(first.primarySoldCost)} +{" "}
                      {formatMXN(first.mermaCost)} +{" "}
                      {formatMXN(first.remainingInventoryValue)} ={" "}
                      {formatMXN(first.primaryCost)}
                    </p>
                    <p className="mt-1 font-semibold text-gray-400">
                      Ejemplo real (remesa #{first.batchId}):
                    </p>
                    <p className="rounded bg-gray-900 px-1 py-0.5 font-mono text-[10px] text-blue-400">
                      Costo primario vendido + Merma + Inventario restante =
                      Costo primario de la remesa
                    </p>
                  </>
                }
              />
              <ColumnHeaderWithTooltip
                label="Costo de operación"
                align="right"
                tooltipTitle="Costo de operación de la remesa"
                tooltipDesc={
                  <>
                    <p>
                      Porcentaje que representan la nómina más el combustible
                      del periodo anterior entre las ventas reales de ese
                      periodo, aplicado a las ventas reales de esta remesa.
                    </p>
                    <p className="mt-1 font-semibold text-gray-400">
                      Periodo anterior: {periodLabel}
                    </p>
                    <p>
                      Nómina periodo anterior:{" "}
                      {formatMXN(report.previousPeriodPayroll)}
                    </p>
                    <p>
                      Combustible periodo anterior:{" "}
                      {formatMXN(report.previousPeriodFuel)}
                    </p>
                    <p>
                      Ventas reales periodo anterior:{" "}
                      {formatMXN(report.previousPeriodRealSales)}
                    </p>
                    <p className="rounded bg-gray-900 px-1 py-0.5 font-mono text-[10px] text-blue-400">
                      ({formatMXN(report.previousPeriodPayroll)} +{" "}
                      {formatMXN(report.previousPeriodFuel)}) ÷{" "}
                      {formatMXN(report.previousPeriodRealSales)} ={" "}
                      {formatPercent(report.operatingRate)}
                    </p>
                    <p className="rounded bg-gray-900 px-1 py-0.5 font-mono text-[10px] text-blue-400">
                      {formatPercent(report.operatingRate)} ×{" "}
                      {formatMXN(first.realSales)} ={" "}
                      {formatMXN(first.operatingCost)}
                    </p>
                  </>
                }
              />
              <ColumnHeaderWithTooltip
                label="Ventas"
                align="right"
                tooltipTitle="Ventas reales de la remesa"
                tooltipDesc={
                  <>
                    <p>
                      Monto de las ventas registradas de esta remesa, excluyendo
                      la venta del aliado. Pasa el cursor sobre el monto para
                      ver cuánto se ignora del aliado.
                    </p>
                    <p className="mt-1 font-semibold text-gray-400">
                      Ejemplo real (remesa #{first.batchId}):
                    </p>
                    <p className="rounded bg-gray-900 px-1 py-0.5 font-mono text-[10px] text-blue-400">
                      {formatMXN(firstTotalRegisteredSales)} −{" "}
                      {formatMXN(first.allySalesAmount)} ={" "}
                      {formatMXN(first.realSales)}
                    </p>
                  </>
                }
              />
              <ColumnHeaderWithTooltip
                label="Costo total"
                align="right"
                tooltipTitle="Costo total de la remesa"
                tooltipDesc={
                  <>
                    <p>
                      Suma del costo primario de lo vendido, la merma y el costo
                      de operación.
                    </p>
                    <p className="mt-1 font-semibold text-gray-400">Fórmula:</p>
                    <p className="rounded bg-gray-900 px-1 py-0.5 font-mono text-[10px] text-blue-400">
                      Costo primario + Costo de merma + Costo de operación
                    </p>
                    <p className="mt-1 font-semibold text-gray-400">
                      Ejemplo real (remesa #{first.batchId}):
                    </p>
                    <p className="rounded bg-gray-900 px-1 py-0.5 font-mono text-[10px] text-blue-400">
                      {formatMXN(first.primarySoldCost)} +{" "}
                      {formatMXN(first.mermaCost)} +{" "}
                      {formatMXN(first.operatingCost)} ={" "}
                      {formatMXN(first.totalCost)}
                    </p>
                  </>
                }
              />
              <ColumnHeaderWithTooltip
                label="Utilidad o pérdida"
                align="right"
                tooltipTitle="Utilidad o pérdida de la remesa"
                tooltipDesc={
                  <>
                    <p>
                      Ventas reales de la remesa menos su costo total. Se pinta
                      verde si es positiva y roja si es negativa.
                    </p>
                    <p className="mt-1 font-semibold text-gray-400">Fórmula:</p>
                    <p className="rounded bg-gray-900 px-1 py-0.5 font-mono text-[10px] text-blue-400">
                      Ventas − Costo total
                    </p>
                    <p className="mt-1 font-semibold text-gray-400">
                      Ejemplo real (remesa #{first.batchId}):
                    </p>
                    <p className="rounded bg-gray-900 px-1 py-0.5 font-mono text-[10px] text-blue-400">
                      {formatMXN(first.realSales)} −{" "}
                      {formatMXN(first.totalCost)} ={" "}
                      {formatMXN(first.profitOrLoss)}
                    </p>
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
                  <TableCell className="font-medium text-white">
                    <button
                      onClick={() => setPreviewBatchId(row.batchId)}
                      className="text-blue-400 hover:text-blue-300 hover:underline"
                    >
                      #{row.batchId}
                    </button>
                  </TableCell>
                  <TableCell className="text-gray-300">
                    {row.entityName}
                  </TableCell>
                  <TableCell className="text-gray-300">
                    {formatHumanDate(row.entryDate, "short")}
                  </TableCell>
                  <TableCell className="text-right">
                    {unitType === "EGG" ? (
                      <div className="flex justify-end">
                        <EggQuantityDisplay
                          totalPieces={row.soldQuantity}
                          className="text-xs"
                        />
                      </div>
                    ) : (
                      <span className="text-gray-300">
                        {formatNumber(row.soldQuantity)}{" "}
                        <span className="text-xs text-gray-500">aves</span>
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="group relative inline-flex items-center justify-end gap-1">
                      <span className="text-rose-300">
                        {formatMXN(row.mermaCost)}
                      </span>
                      <HiInformationCircle className="text-[11px] text-gray-500 transition-colors group-hover:text-blue-400" />
                      <div className="absolute top-full right-0 z-50 mt-1 hidden w-44 rounded-lg border border-gray-800 bg-gray-950 p-2 text-center shadow-xl group-hover:block">
                        {unitType === "EGG" ? (
                          <EggQuantityDisplay
                            totalPieces={row.adjustedQuantity}
                            className="justify-center text-xs"
                          />
                        ) : (
                          <span className="text-[11px] text-gray-300">
                            {formatNumber(row.adjustedQuantity)} aves
                          </span>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-right text-orange-300">
                    {formatMXN(row.primarySoldCost)}
                  </TableCell>
                  <TableCell className="text-right text-sky-300">
                    {formatMXN(row.remainingInventoryValue)}
                  </TableCell>
                  <TableCell className="text-right text-amber-300">
                    <div className="group relative inline-flex items-center justify-end gap-1">
                      <span>{formatMXN(row.operatingCost)}</span>
                      <HiInformationCircle className="text-[11px] text-gray-500 transition-colors group-hover:text-blue-400" />
                      <div
                        data-testid={`operating-cost-info-${row.batchId}`}
                        className="absolute top-full right-0 z-50 mt-1 hidden w-72 rounded-lg border border-gray-800 bg-gray-950 p-3 text-left text-[11px] leading-relaxed font-normal text-gray-300 shadow-xl group-hover:block"
                      >
                        <p className="mb-1 border-b border-gray-800 pb-1 font-semibold text-white">
                          Cálculo del costo de operación
                        </p>
                        <p>Periodo anterior: {periodLabel}</p>
                        <p>
                          Nómina periodo anterior:{" "}
                          {formatMXN(report.previousPeriodPayroll)}
                        </p>
                        <p>
                          Combustible periodo anterior:{" "}
                          {formatMXN(report.previousPeriodFuel)}
                        </p>
                        <p>
                          Ventas reales periodo anterior:{" "}
                          {formatMXN(report.previousPeriodRealSales)}
                        </p>
                        <p className="rounded bg-gray-900 px-1 py-0.5 font-mono text-[10px] text-blue-400">
                          ({formatMXN(report.previousPeriodPayroll)} +{" "}
                          {formatMXN(report.previousPeriodFuel)}) ÷{" "}
                          {formatMXN(report.previousPeriodRealSales)} ={" "}
                          {formatPercent(report.operatingRate)}
                        </p>
                        <p className="rounded bg-gray-900 px-1 py-0.5 font-mono text-[10px] text-blue-400">
                          {formatPercent(report.operatingRate)} ×{" "}
                          {formatMXN(row.realSales)} ={" "}
                          {formatMXN(row.operatingCost)}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-right text-green-300">
                    <div className="group relative inline-flex items-center justify-end gap-1">
                      <span>{formatMXN(row.realSales)}</span>
                      <HiInformationCircle className="text-[11px] text-gray-500 transition-colors group-hover:text-blue-400" />
                      <div
                        data-testid={`ally-info-${row.batchId}`}
                        className="absolute top-full right-0 z-50 mt-1 hidden w-60 rounded-lg border border-gray-800 bg-gray-950 p-3 text-left text-[11px] leading-relaxed font-normal text-gray-300 shadow-xl group-hover:block"
                      >
                        <p className="mb-1 border-b border-gray-800 pb-1 font-semibold text-white">
                          Venta aliado ignorada
                        </p>
                        <p>Se excluye de las Ventas de esta remesa.</p>
                        <p className="mt-1">
                          Monto ignorado: {formatMXN(row.allySalesAmount)}
                        </p>
                        <div className="mt-1">
                          {unitType === "EGG" ? (
                            <EggQuantityDisplay
                              totalPieces={row.allyQuantity}
                              className="text-xs"
                            />
                          ) : (
                            <>
                              <p>{formatNumber(row.allyQuantity)} aves</p>
                              <p>
                                Peso aliado: {formatNumber(row.allyWeight)} kg
                              </p>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-right text-gray-200">
                    {formatMXN(row.totalCost)}
                  </TableCell>
                  <TableCell
                    className={`text-right font-semibold ${profitClass}`}
                  >
                    {formatMXN(row.profitOrLoss)}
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
