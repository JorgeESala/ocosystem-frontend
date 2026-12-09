import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { formatHumanDate } from "@/utils/date.utils";
import { formatMXN } from "@/utils/moneyNumbers";
import type { BusinessUnitPending, PendingBranch } from "../types";

interface Props {
  items: BusinessUnitPending[];
  asOf: string;
  branches?: PendingBranch[];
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
  asOf,
  branches = [],
}: Props) {
  const visible = items.filter((item) => item.expectedCash !== 0);
  if (visible.length === 0) return null;

  const positive = visible.filter((item) => item.expectedCash > 0);
  const negative = visible.filter((item) => item.expectedCash < 0);
  const total = visible.reduce((sum, item) => sum + item.expectedCash, 0);
  const positiveTotal = positive.reduce(
    (sum, item) => sum + item.expectedCash,
    0,
  );
  const ordered = [...positive, ...negative];
  const branchRows = branches
    .map((branch) => {
      const branchItems = branch.expectedByBusinessUnit ?? [];
      const branchTotal = branchItems.reduce(
        (sum, item) => sum + item.expectedCash,
        0,
      );
      const positiveBranchItems = branchItems.filter(
        (item) => item.expectedCash > 0,
      );
      const positiveBranchTotal = positiveBranchItems.reduce(
        (sum, item) => sum + item.expectedCash,
        0,
      );
      const top = [...positiveBranchItems].sort(
        (a, b) => b.expectedCash - a.expectedCash,
      )[0];
      return {
        branchId: branch.branchId,
        branchName: branch.branchName,
        total: branchTotal,
        top,
        topShare:
          top && positiveBranchTotal > 0
            ? (top.expectedCash / positiveBranchTotal) * 100
            : null,
        share:
          branchTotal > 0 && positiveTotal > 0
            ? (branchTotal / positiveTotal) * 100
            : null,
      };
    })
    .filter((row) => row.total !== 0)
    .sort((a, b) => b.total - a.total);
  const showBranchList = branchRows.length > 1;

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-950/60 p-5">
      <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h3 className="text-base font-semibold text-white">
            Esperado por unidad de negocio
          </h3>
          <p className="text-xs text-slate-400">
            Rango completo de control hasta {formatHumanDate(asOf)} · incluye
            días ya recibidos
          </p>
        </div>
        <span className="text-[11px] text-slate-500">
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
                  Total
                </span>
                <span className="font-mono text-lg font-semibold text-white">
                  {formatMXN(roundCents(total))}
                </span>
              </div>
            </>
          ) : (
            <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-700 text-sm text-slate-500">
              Sin importes positivos para graficar
            </div>
          )}
        </div>

        <div
          className={`grid gap-5 ${showBranchList ? "sm:grid-cols-2" : ""}`}
        >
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

          {showBranchList && (
            <div className="space-y-2">
              <div>
                <p className="text-[10px] font-semibold tracking-[0.18em] text-slate-500 uppercase">
                  Por sucursal
                </p>
                <p className="text-[11px] text-slate-500">Esperado del rango</p>
              </div>
              {branchRows.map((row) => (
                <div
                  key={row.branchId}
                  className="flex items-start justify-between gap-3 border-b border-slate-800/70 pb-1 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-300">
                      {row.branchName}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {row.top
                        ? `${row.top.businessUnitName} ${row.topShare?.toFixed(0)}%`
                        : "—"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p
                      className={`font-bold ${
                        row.total < 0 ? "text-rose-300" : "text-white"
                      }`}
                    >
                      {formatMXN(roundCents(row.total))}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {row.share != null
                        ? `${row.share.toFixed(1)}%`
                        : "Negativo"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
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
