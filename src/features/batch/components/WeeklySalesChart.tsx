import React, { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { Spinner } from "flowbite-react";
import type { BusinessUnitType } from "../types.batch";
import { useWeeklySalesReport } from "../api/batch.queries";
import { formatMXN } from "@/utils/moneyNumbers";
import { EggQuantityDisplay } from "./egg/EggQuantityDisplay";
import type { SupplierBreakdownItem } from "../types.batch";

interface WeeklySalesChartProps {
  unitType: BusinessUnitType;
  startDate: Date | null;
  endDate: Date | null;
  fixedWeeks?: boolean;
}

interface TooltipPayloadItem {
  value: number;
  name: string;
  dataKey: string;
  payload?: {
    totalSales?: number;
    allySales?: number;
    allyWeight?: number;
  };
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
  unitType: BusinessUnitType;
  ally?: boolean;
}

export const CustomTooltip: React.FC<CustomTooltipProps> = ({
  active,
  payload,
  label,
  unitType,
  ally = false,
}) => {
  if (!active || !payload?.length) return null;
  const data = payload[0].payload;
  const sales = Number(ally ? data?.allySales : data?.totalSales) || 0;
  const weight = Number(data?.allyWeight) || 0;

  return (
    <div className="rounded-lg border border-gray-600 bg-gray-900 p-3 shadow-xl">
      <p className="mb-2 text-xs font-semibold text-gray-300">{label}</p>
      {payload.map((item, i) => (
        <div key={i} className="flex items-center gap-2 text-sm">
          {item.name === "totalQuantity" || item.name === "allyQuantity" ? (
            unitType === "EGG" ? (
              <EggQuantityDisplay
                totalPieces={item.value}
                className="text-xs"
              />
            ) : (
              <span className="font-medium text-white">
                {item.value.toLocaleString("es-MX")}{" "}
                {unitType === "LIVE_CHICKEN" ? "aves" : "unid."}
              </span>
            )
          ) : (
            <span className="font-medium text-green-400">
              {formatMXN(item.value)}
            </span>
          )}
          <span className="text-[10px] text-gray-500">
            {item.name === "totalQuantity" || item.name === "allyQuantity"
              ? ally
                ? "Aliado"
                : "Vendido"
              : "Ventas ($)"}
          </span>
        </div>
      ))}
      {unitType === "LIVE_CHICKEN" && ally && weight > 0 && (
        <p className="mt-1 text-xs text-gray-300">{weight.toFixed(2)} kg</p>
      )}
      {sales > 0 && (
        <p className="mt-1 text-xs font-medium text-green-400">
          {formatMXN(sales)}
        </p>
      )}
    </div>
  );
};

const formatWeekLabel = (
  weekStart: string,
  filterStart: Date | null,
  filterEnd: Date | null,
): string => {
  const weekStartDate = new Date(`${weekStart}T00:00:00`);
  const weekEndDate = new Date(weekStartDate);
  weekEndDate.setDate(weekEndDate.getDate() + 6);

  const clippedStart =
    filterStart && weekStartDate < filterStart
      ? new Date(filterStart)
      : weekStartDate;
  const clippedEnd =
    filterEnd && weekEndDate > filterEnd ? new Date(filterEnd) : weekEndDate;

  const startDay = clippedStart.getDate();
  const endDay = clippedEnd.getDate();
  const month = new Intl.DateTimeFormat("es-MX", { month: "short" }).format(
    clippedStart,
  );
  return `${startDay}-${endDay} ${month}`;
};

export const WeeklySalesChart: React.FC<WeeklySalesChartProps> = ({
  unitType,
  startDate,
  endDate,
  fixedWeeks = false,
}) => {
  const startDateStr = startDate ? startDate.toISOString().split("T")[0] : null;
  const endDateStr = endDate ? endDate.toISOString().split("T")[0] : null;

  const { data: rawData = [], isLoading } = useWeeklySalesReport(
    startDateStr,
    endDateStr,
    fixedWeeks,
  );

  const weeklyData = rawData.map((w) => ({
    ...w,
    allyQuantity: Number(w.allyQuantity || 0),
    allyWeight: Number(w.allyWeight || 0),
    allySales: Number(w.allySales || 0),
    label: formatWeekLabel(w.weekStart, startDate, endDate),
  }));

  const supplierTotals = useMemo<SupplierBreakdownItem[]>(() => {
    const map = new Map<number, SupplierBreakdownItem>();
    for (const week of rawData) {
      for (const item of week.supplierBreakdown ?? []) {
        const existing = map.get(item.supplierId);
        if (existing) {
          existing.totalQuantity += item.totalQuantity;
          existing.totalSales += item.totalSales;
        } else {
          map.set(item.supplierId, { ...item });
        }
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => b.totalQuantity - a.totalQuantity,
    );
  }, [rawData]);

  if (isLoading) {
    return (
      <div className="flex h-48 items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (weeklyData.length === 0) {
    return (
      <div className="rounded-lg border border-gray-700 bg-gray-800 p-6">
        <p className="text-center text-sm text-gray-400">
          No hay ventas registradas en este periodo.
        </p>
      </div>
    );
  }

  const totalQuantity = weeklyData.reduce((sum, w) => sum + w.totalQuantity, 0);
  const totalSales = weeklyData.reduce((sum, w) => sum + w.totalSales, 0);
  const weeklyAvg =
    weeklyData.length > 0 ? totalQuantity / weeklyData.length : 0;
  const bestWeek = weeklyData.reduce(
    (best, w) => (w.totalQuantity > best.totalQuantity ? w : best),
    weeklyData[0],
  );

  const allyTotalQuantity = weeklyData.reduce(
    (sum, w) => sum + w.allyQuantity,
    0,
  );
  const allyTotalWeight = weeklyData.reduce((sum, w) => sum + w.allyWeight, 0);
  const allyTotalSales = weeklyData.reduce((sum, w) => sum + w.allySales, 0);
  const allyWeeklyAvg =
    weeklyData.length > 0 ? allyTotalQuantity / weeklyData.length : 0;
  const allyBestWeek = weeklyData.reduce(
    (best, w) => (w.allyQuantity > best.allyQuantity ? w : best),
    weeklyData[0],
  );
  const hasAllySales = allyTotalQuantity > 0 || allyTotalSales > 0;

  const unitLabel = unitType === "LIVE_CHICKEN" ? "aves" : "unidades";
  const isEgg = unitType === "EGG";

  const renderQuantity = (quantity: number, className = "text-xs") =>
    isEgg ? (
      <EggQuantityDisplay totalPieces={quantity} className={className} />
    ) : (
      <span className="text-lg font-bold text-white">
        {quantity.toLocaleString("es-MX")}{" "}
        <span className="text-xs font-normal text-gray-400">{unitLabel}</span>
      </span>
    );

  return (
    <div className="space-y-6">
      <section className="space-y-4" data-testid="real-weekly-sales">
        <div className="rounded-lg border border-gray-700 bg-gray-800 p-4">
          <h3 className="mb-4 text-sm font-semibold text-white">
            Ventas Reales por Semana
          </h3>

          <ResponsiveContainer width="100%" height={300}>
            <BarChart
              data={weeklyData}
              margin={{ top: 10, right: 10, left: 0, bottom: 20 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#374151"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fill: "#9CA3AF", fontSize: 11 }}
                tickLine={false}
                axisLine={{ stroke: "#4B5563" }}
                angle={-45}
                textAnchor="end"
                height={60}
              />
              <YAxis
                tick={{ fill: "#9CA3AF", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                width={50}
              />
              <Tooltip content={<CustomTooltip unitType={unitType} />} />
              <Bar
                dataKey="totalQuantity"
                name="totalQuantity"
                radius={[4, 4, 0, 0]}
              >
                {weeklyData.map((entry) => (
                  <Cell
                    key={entry.weekStart}
                    fill={
                      entry.weekStart === bestWeek.weekStart
                        ? "#3B82F6"
                        : "#6366F1"
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-gray-700 bg-gray-800 p-3 text-center">
            <p className="text-[10px] tracking-wider text-gray-500 uppercase">
              Total Vendido
            </p>
            <div className="mt-1 flex items-center justify-center">
              {renderQuantity(totalQuantity)}
            </div>
            {supplierTotals.length > 0 && (
              <div className="mt-3 border-t border-gray-700 pt-2 text-left">
                <p className="mb-1 text-[10px] tracking-wider text-gray-500 uppercase">
                  Por proveedor
                </p>
                <ul className="space-y-1">
                  {supplierTotals.map((s) => (
                    <li
                      key={s.supplierId}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="truncate text-gray-300">
                        {s.supplierName}
                      </span>
                      {isEgg ? (
                        <EggQuantityDisplay
                          totalPieces={s.totalQuantity}
                          className="text-[10px]"
                        />
                      ) : (
                        <span className="text-gray-300">
                          {s.totalQuantity.toLocaleString("es-MX")}{" "}
                          <span className="text-[10px] text-gray-500">
                            {unitLabel}
                          </span>
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <div className="rounded-lg border border-gray-700 bg-gray-800 p-3 text-center">
            <p className="text-[10px] tracking-wider text-gray-500 uppercase">
              Total Ventas
            </p>
            <p className="mt-1 text-lg font-bold text-green-400">
              {formatMXN(totalSales)}
            </p>
          </div>
          <div className="rounded-lg border border-gray-700 bg-gray-800 p-3 text-center">
            <p className="text-[10px] tracking-wider text-gray-500 uppercase">
              Promedio / Semana
            </p>
            <div className="mt-1 flex items-center justify-center">
              {isEgg ? (
                <EggQuantityDisplay
                  totalPieces={Math.round(weeklyAvg)}
                  className="text-xs"
                />
              ) : (
                <span className="text-lg font-bold text-blue-400">
                  {weeklyAvg.toFixed(0)}{" "}
                  <span className="text-xs font-normal text-gray-400">
                    {unitLabel}
                  </span>
                </span>
              )}
            </div>
          </div>
          <div className="rounded-lg border border-gray-700 bg-gray-800 p-3 text-center">
            <p className="text-[10px] tracking-wider text-gray-500 uppercase">
              Mejor Semana
            </p>
            <div className="mt-1 flex items-center justify-center">
              {isEgg ? (
                <EggQuantityDisplay
                  totalPieces={bestWeek.totalQuantity}
                  className="text-xs"
                />
              ) : (
                <span className="text-lg font-bold text-purple-400">
                  {bestWeek.totalQuantity}{" "}
                  <span className="text-xs font-normal text-gray-400">
                    {unitLabel}
                  </span>
                </span>
              )}
            </div>
            <p className="text-[10px] text-gray-500">{bestWeek.label}</p>
          </div>
        </div>
      </section>

      <section className="space-y-4" data-testid="ally-weekly-sales">
        <div className="rounded-lg border border-amber-700/40 bg-gray-800 p-4">
          <h3 className="mb-4 text-sm font-semibold text-white">
            Ventas Aliado por Semana
          </h3>

          {!hasAllySales ? (
            <p className="py-10 text-center text-sm text-gray-400">
              No hay ventas de aliados en este periodo.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={weeklyData}
                margin={{ top: 10, right: 10, left: 0, bottom: 20 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#374151"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#9CA3AF", fontSize: 11 }}
                  tickLine={false}
                  axisLine={{ stroke: "#4B5563" }}
                  angle={-45}
                  textAnchor="end"
                  height={60}
                />
                <YAxis
                  tick={{ fill: "#9CA3AF", fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  width={50}
                />
                <Tooltip content={<CustomTooltip unitType={unitType} ally />} />
                <Bar
                  dataKey="allyQuantity"
                  name="allyQuantity"
                  radius={[4, 4, 0, 0]}
                >
                  {weeklyData.map((entry) => (
                    <Cell
                      key={entry.weekStart}
                      fill={
                        entry.weekStart === allyBestWeek.weekStart
                          ? "#F59E0B"
                          : "#D97706"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {hasAllySales && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-amber-700/40 bg-gray-800 p-3 text-center">
              <p className="text-[10px] tracking-wider text-amber-400 uppercase">
                Total Aliado
              </p>
              <div className="mt-1 flex items-center justify-center">
                {renderQuantity(allyTotalQuantity)}
              </div>
              {unitType === "LIVE_CHICKEN" && allyTotalWeight > 0 && (
                <p className="text-[10px] text-gray-500">
                  {allyTotalWeight.toFixed(2)} kg
                </p>
              )}
            </div>
            <div className="rounded-lg border border-amber-700/40 bg-gray-800 p-3 text-center">
              <p className="text-[10px] tracking-wider text-amber-400 uppercase">
                Ventas Aliado
              </p>
              <p className="mt-1 text-lg font-bold text-green-400">
                {formatMXN(allyTotalSales)}
              </p>
            </div>
            <div className="rounded-lg border border-amber-700/40 bg-gray-800 p-3 text-center">
              <p className="text-[10px] tracking-wider text-amber-400 uppercase">
                Promedio / Semana
              </p>
              <div className="mt-1 flex items-center justify-center">
                {renderQuantity(Math.round(allyWeeklyAvg))}
              </div>
            </div>
            <div className="rounded-lg border border-amber-700/40 bg-gray-800 p-3 text-center">
              <p className="text-[10px] tracking-wider text-amber-400 uppercase">
                Mejor Semana
              </p>
              <div className="mt-1 flex items-center justify-center">
                {renderQuantity(allyBestWeek.allyQuantity)}
              </div>
              <p className="text-[10px] text-gray-500">{allyBestWeek.label}</p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
