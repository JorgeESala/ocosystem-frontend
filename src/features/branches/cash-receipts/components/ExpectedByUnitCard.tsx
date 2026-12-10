import { useEffect, useState } from "react";
import { Button, Datepicker, Label, Spinner } from "flowbite-react";
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import {
  formatDateRange,
  formatHumanDate,
  stringToDate,
  toLocalDateString,
} from "@/utils/date.utils";
import { formatMXN } from "@/utils/moneyNumbers";
import type { BusinessUnitPending, PendingBranch } from "../types";

interface Props {
  items: BusinessUnitPending[];
  pendingItems: BusinessUnitPending[];
  asOf: string;
  branches?: PendingBranch[];
  expectedFrom: Date | null;
  expectedTo: Date | null;
  onExpectedFromChange: (date: Date | null) => void;
  onExpectedToChange: (date: Date | null) => void;
  isFetching?: boolean;
}

const BU_COLORS = [
  "#3B82F6",
  "#10B981",
  "#F59E0B",
  "#8B5CF6",
  "#EF4444",
  "#06B6D4",
  "#84CC16",
  "#F97316",
  "#EC4899",
  "#14B8A6",
  "#D946EF",
  "#EAB308",
];

const colorForUnit = (unitId: number, index: number) =>
  BU_COLORS[Math.abs(unitId || index) % BU_COLORS.length];

const roundCents = (value: number) => Math.round(value * 100) / 100;

interface PercentLabelProps {
  cx?: string | number;
  cy?: string | number;
  midAngle?: string | number;
  innerRadius?: string | number;
  outerRadius?: string | number;
  percent?: string | number;
}

const renderPercentLabel = (props: PercentLabelProps) => {
  const cx = Number(props.cx);
  const cy = Number(props.cy);
  const midAngle = Number(props.midAngle);
  const innerRadius = Number(props.innerRadius);
  const outerRadius = Number(props.outerRadius);
  const percent = Number(props.percent);

  if (
    ![cx, cy, midAngle, innerRadius, outerRadius, percent].every(
      Number.isFinite,
    )
  ) {
    return null;
  }

  const RADIAN = Math.PI / 180;
  const radius = 25 + innerRadius + (outerRadius - innerRadius);
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);

  return (
    <text
      x={x}
      y={y}
      fill="#9CA3AF"
      textAnchor={x > cx ? "start" : "end"}
      dominantBaseline="central"
      className="text-[10px] font-bold"
    >
      {`${(percent * 100).toFixed(1)}%`}
    </text>
  );
};

export default function ExpectedByUnitCard({
  items,
  pendingItems,
  asOf,
  branches = [],
  expectedFrom,
  expectedTo,
  onExpectedFromChange,
  onExpectedToChange,
  isFetching = false,
}: Props) {
  const [selectedBranchId, setSelectedBranchId] = useState<number | null>(null);
  const [pendingOnly, setPendingOnly] = useState(false);

  useEffect(() => {
    if (selectedBranchId == null) return;
    const stillAvailable =
      branches.length > 1 &&
      branches.some((branch) => branch.branchId === selectedBranchId);
    if (!stillAvailable) {
      setSelectedBranchId(null);
    }
  }, [branches, selectedBranchId]);

  const selectedBranch =
    branches.find((branch) => branch.branchId === selectedBranchId) ?? null;
  const scopedItems = selectedBranch
    ? pendingOnly
      ? (selectedBranch.pendingExpectedByBusinessUnit ?? [])
      : (selectedBranch.expectedByBusinessUnit ?? [])
    : pendingOnly
      ? pendingItems
      : items;
  const visible = scopedItems.filter((item) => item.expectedCash !== 0);
  const hasRange = expectedFrom != null || expectedTo != null;
  const maxDate = asOf ? stringToDate(asOf) : undefined;
  const earliestTrackingStart = branches.reduce<string | null>(
    (earliest, branch) => {
      if (!branch.trackingStartDate) return earliest;
      if (earliest == null || branch.trackingStartDate < earliest) {
        return branch.trackingStartDate;
      }
      return earliest;
    },
    null,
  );
  const minDate = earliestTrackingStart
    ? stringToDate(earliestTrackingStart)
    : undefined;
  const rangeLabel =
    expectedFrom && expectedTo
      ? formatDateRange(expectedFrom, expectedTo)
      : expectedFrom
        ? `desde ${formatHumanDate(toLocalDateString(expectedFrom))}`
        : expectedTo
          ? `hasta ${formatHumanDate(toLocalDateString(expectedTo))}`
          : null;

  if (
    !selectedBranch &&
    !hasRange &&
    items.length === 0 &&
    pendingItems.length === 0
  ) {
    return null;
  }

  const positive = visible.filter((item) => item.expectedCash > 0);
  const negative = visible.filter((item) => item.expectedCash < 0);
  const total = visible.reduce((sum, item) => sum + item.expectedCash, 0);
  const positiveTotal = positive.reduce(
    (sum, item) => sum + item.expectedCash,
    0,
  );
  const ordered = [...positive, ...negative];
  const showSelector = branches.length > 1;
  const emptyMessage = selectedBranch
    ? pendingOnly
      ? "Sin pendiente para esta sucursal en el rango"
      : "Sin esperado para esta sucursal en el rango"
    : pendingOnly
      ? "Sin pendiente por días en el rango seleccionado"
      : hasRange
        ? "Sin esperado para el rango seleccionado"
        : "Sin importes positivos para graficar";
  const subtitle = pendingOnly
    ? `Solo pendiente del rango${rangeLabel ? ` · ${rangeLabel}` : ""}`
    : hasRange && rangeLabel
      ? `Rango ${rangeLabel}`
      : `Rango completo de control hasta ${formatHumanDate(asOf)}`;

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-950/60 p-5">
      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h3 className="text-base font-semibold text-white">
            Esperado por unidad de negocio
          </h3>
          <p className="text-xs text-slate-400">
            {subtitle}
            {selectedBranch ? ` · ${selectedBranch.branchName}` : ""}
            {pendingOnly ? " · sin saldo anterior" : " · incluye días ya recibidos"}
          </p>
        </div>
        <div className="flex flex-col gap-1 sm:items-end">
          {showSelector && (
            <select
              aria-label="Sucursal del esperado"
              value={selectedBranchId ?? ""}
              onChange={(event) =>
                setSelectedBranchId(
                  event.target.value ? Number(event.target.value) : null,
                )
              }
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 sm:w-auto [&>option]:bg-slate-900 [&>option]:text-slate-200"
            >
              <option value="">Todas las sucursales</option>
              {branches.map((branch) => (
                <option key={branch.branchId} value={branch.branchId}>
                  {branch.branchName}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-end gap-3 rounded-xl border border-slate-800/70 bg-slate-900/40 p-3">
        <div className="w-40">
          <Label className="mb-1 block text-[11px] text-slate-400">Desde</Label>
          <Datepicker
            language="es-MX"
            value={expectedFrom}
            onChange={onExpectedFromChange}
            minDate={minDate}
            maxDate={expectedTo ?? maxDate}
          />
        </div>
        <div className="w-40">
          <Label className="mb-1 block text-[11px] text-slate-400">Hasta</Label>
          <Datepicker
            language="es-MX"
            value={expectedTo}
            onChange={onExpectedToChange}
            minDate={expectedFrom ?? minDate}
            maxDate={maxDate}
          />
        </div>
        <Button
          size="xs"
          color={pendingOnly ? "blue" : "gray"}
          onClick={() => setPendingOnly((value) => !value)}
          aria-pressed={pendingOnly}
        >
          {pendingOnly ? "Ver esperado del rango" : "Ver solo pendiente"}
        </Button>
        {isFetching && (
          <span data-testid="expected-range-loading" className="pb-1">
            <Spinner size="sm" />
          </span>
        )}
        <span className="ml-auto pb-1 text-[11px] text-slate-500">
          El saldo anterior no se incluye aquí
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[280px_1fr] lg:items-center">
        <div className="relative h-56 w-full">
          {positive.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart
                  margin={{ top: 10, right: 10, bottom: 10, left: 10 }}
                >
                  <Pie
                    data={positive as never[]}
                    dataKey="expectedCash"
                    nameKey="businessUnitName"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={78}
                    paddingAngle={4}
                    label={renderPercentLabel}
                  >
                    {positive.map((item, index) => (
                      <Cell
                        key={item.businessUnitId}
                        fill={colorForUnit(item.businessUnitId, index)}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1F2937",
                      border: "none",
                      borderRadius: "8px",
                    }}
                    itemStyle={{ color: "#fff" }}
                    formatter={(value: number) =>
                      formatMXN(roundCents(value))
                    }
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[10px] font-semibold tracking-[0.18em] text-slate-500 uppercase">
                  {pendingOnly ? "Pendiente" : "Total"}
                </span>
                <span className="font-mono text-lg font-semibold text-white">
                  {formatMXN(roundCents(total))}
                </span>
              </div>
            </>
          ) : (
            <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-700 px-4 text-center text-sm text-slate-500">
              {emptyMessage}
            </div>
          )}
        </div>

        <div className="grid content-start gap-x-6 gap-y-2">
          {ordered.map((item, index) => {
            const isNegative = item.expectedCash < 0;
            const percentage =
              !isNegative && positiveTotal > 0
                ? (item.expectedCash / positiveTotal) * 100
                : null;
            return (
              <div
                key={`${item.businessUnitId}-${item.businessUnitName}`}
                className="flex items-center justify-between gap-4 border-b border-slate-800/70 pb-1 text-xs"
              >
                <div className="flex items-start gap-2">
                  <div
                    className="mt-1 h-3 w-3 flex-shrink-0 rounded-full"
                    style={{
                      backgroundColor: isNegative
                        ? "#F43F5E"
                        : colorForUnit(item.businessUnitId, index),
                    }}
                  />
                  <span className="leading-tight font-medium text-slate-300">
                    {item.businessUnitName}
                  </span>
                </div>
                <div className="flex flex-col items-end">
                  <span
                    className={`font-bold ${
                      isNegative ? "text-rose-300" : "text-white"
                    }`}
                  >
                    {formatMXN(roundCents(item.expectedCash))}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    {percentage != null
                      ? `${percentage.toFixed(1)}%`
                      : "Negativo"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {negative.length > 0 && (
        <p className="mt-3 text-[11px] text-rose-300/80">
          Las unidades con importe negativo se muestran en la leyenda y no se
          grafican.
        </p>
      )}
    </section>
  );
}
