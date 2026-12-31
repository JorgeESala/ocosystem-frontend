import { useMemo, useState } from "react";
import { Badge, Button, Progress } from "flowbite-react";
import { Link } from "react-router-dom";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { EggQuantityDisplay } from "@/features/batch/components/egg/EggQuantityDisplay";
import { useExecutiveDashboardData } from "@/features/executive-dashboard/api/executiveDashboard.queries";
import {
  EXECUTIVE_DASHBOARD_HELP as HELP,
  ExecutiveDashboardMetricHelp,
  type ExecutiveDashboardMetricHelpData,
} from "@/features/executive-dashboard/components/ExecutiveDashboardMetricHelp";
import {
  calculateDeltaPct,
  calculateMarginPct,
  getMarginBase,
  getProfitLabel,
  sumAvailable,
} from "@/features/executive-dashboard/utils/aggregation";
import {
  formatPeriodComparison,
  getPeriodRange,
} from "@/features/executive-dashboard/utils/periods";
import type {
  ExecutiveHealth,
  ExecutiveUnitCode,
  ExecutiveUnitView,
  PeriodPreset,
} from "@/features/executive-dashboard/types/executiveDashboard.types";
import type { BusinessType } from "@/business/business.types";

type DashboardTab = "overview" | "finance" | "trends";
type DashboardMetric = "sales" | "profit" | "cash";

const PRESETS: { value: PeriodPreset; label: string }[] = [
  { value: "7D", label: "7D" },
  { value: "30D", label: "30D" },
  { value: "month", label: "Este mes" },
  { value: "previousMonth", label: "Mes pasado" },
];

const TABS: { value: DashboardTab; label: string }[] = [
  { value: "overview", label: "Resumen general" },
  { value: "finance", label: "Comparativa y finanzas" },
  { value: "trends", label: "Tendencias y cobertura" },
];

const UNIT_COLORS: Record<ExecutiveUnitCode, string> = {
  BRANCHES: "#38bdf8",
  LIVE_CHICKEN: "#34d399",
  EGG: "#fbbf24",
};

const UNIT_COLOR_CLASSES: Record<ExecutiveUnitCode, string> = {
  BRANCHES: "bg-sky-400",
  LIVE_CHICKEN: "bg-emerald-400",
  EGG: "bg-amber-400",
};

const HEALTH_BADGES: Record<
  ExecutiveHealth,
  { label: string; color: "success" | "warning" | "failure" | "gray" | "info" }
> = {
  loading: { label: "Cargando", color: "gray" },
  healthy: { label: "Con información", color: "success" },
  partial: { label: "Información parcial", color: "warning" },
  error: { label: "Error de carga", color: "failure" },
  unavailable: { label: "Sin datos", color: "gray" },
};

const PREPARATION_UNIT_NAMES: Partial<Record<BusinessType, string>> = {
  PIG: "Cerdo",
  VEGETABLES: "Verduras",
  GROCERIES: "Abarrotes",
};

function formatMoney(value: number | null, compact = false): string {
  if (value === null || !Number.isFinite(value)) return "—";

  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    notation: compact ? "compact" : "standard",
    maximumFractionDigits: compact ? 1 : 0,
  }).format(value);
}

function formatNumber(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return value.toLocaleString("es-MX", { maximumFractionDigits: 1 });
}

function formatPercent(value: number | null): string {
  return value === null || !Number.isFinite(value)
    ? "—"
    : `${value.toFixed(1)}%`;
}

function formatDelta(current: number | null, previous: number | null) {
  const delta = calculateDeltaPct(current, previous);
  if (delta === null) {
    return <span className="text-xs text-slate-500">Sin comparativo</span>;
  }

  return (
    <span
      className={`text-xs font-medium ${
        delta >= 0 ? "text-emerald-300" : "text-rose-300"
      }`}
    >
      {delta >= 0 ? "▲" : "▼"} {Math.abs(delta).toFixed(1)}%
    </span>
  );
}

function getDisplayReceivable(unit: ExecutiveUnitView): number | null {
  return unit.receivable ?? unit.pendingReceipt;
}

function getDisplayReceivableLabel(unit: ExecutiveUnitView): string {
  return unit.code === "BRANCHES" ? "Pendiente de recibir" : "Por cobrar";
}

function formatWeekLabel(period: string): string {
  const [year, month, day] = period.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("es-MX", {
    day: "numeric",
    month: "short",
  });
}

function HealthBadge({ health }: { health: ExecutiveHealth }) {
  const badge = HEALTH_BADGES[health];
  return (
    <Badge color={badge.color} className="whitespace-nowrap">
      {badge.label}
    </Badge>
  );
}

function MetricLabel({
  label,
  help,
  className = "text-xs text-slate-400",
}: {
  label: string;
  help: ExecutiveDashboardMetricHelpData;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      <span>{label}</span>
      <ExecutiveDashboardMetricHelp help={help} />
    </span>
  );
}

function UnitCard({
  unit,
  totalSales,
  selected,
  onSelect,
}: {
  unit: ExecutiveUnitView;
  totalSales: number | null;
  selected: boolean;
  onSelect: () => void;
}) {
  const share =
    unit.sales !== null && totalSales !== null && totalSales !== 0
      ? (unit.sales / totalSales) * 100
      : null;
  const margin = calculateMarginPct(
    unit.profit,
    getMarginBase(unit.code, unit.sales, unit.chickenSales),
  );

  return (
    <article
      className={`rounded-xl border bg-slate-900/70 p-4 transition sm:p-5 ${
        selected
          ? "border-blue-400 ring-1 ring-blue-400"
          : "border-slate-700 hover:border-slate-500"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="min-w-0">
            <button
              type="button"
              aria-label={`${unit.name} · ver detalle`}
              aria-pressed={selected}
              onClick={onSelect}
              className="flex min-w-0 items-center gap-2.5 text-left focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:outline-none"
            >
              <span
                aria-hidden="true"
                className={`h-3 w-3 shrink-0 rounded-full ${UNIT_COLOR_CLASSES[unit.code]}`}
              />
              <span className="min-w-0">
                <span className="block truncate text-base font-semibold text-white">
                  {unit.name}
                </span>
                <span className="block text-xs text-blue-300">
                  Ver detalle →
                </span>
              </span>
            </button>
          </h3>
          <p className="mt-1">
            <MetricLabel
              label={
                share === null
                  ? "Participación no disponible"
                  : `${share.toFixed(1)}% de las ventas disponibles`
              }
              help={HELP.share}
            />
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <HealthBadge health={unit.health} />
          <ExecutiveDashboardMetricHelp help={HELP.health} align="right" />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div>
          <p>
            <MetricLabel label="Ventas" help={HELP.sales} />
          </p>
          <p className="mt-0.5 text-lg font-semibold text-white">
            {formatMoney(unit.sales, true)}
          </p>
          {formatDelta(unit.sales, unit.previousSales)}
        </div>
        <div>
          <p>
            <MetricLabel label={getProfitLabel(unit.code)} help={HELP.profit} />
          </p>
          <p className="mt-0.5 text-lg font-semibold text-emerald-300">
            {formatMoney(unit.profit, true)}
          </p>
          <p className="text-xs text-slate-400">
            <MetricLabel label="Margen" help={HELP.margin} />{" "}
            {formatPercent(margin)}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3 text-xs">
        <span className="inline-flex items-center gap-1 text-slate-400">
          <MetricLabel label="Caja" help={HELP.cashBalance} />
          <strong className="text-slate-200">
            {formatMoney(unit.cashBalance, true)}
          </strong>
        </span>
        <span
          className={`inline-flex items-center gap-1 ${
            unit.cashFlow === null
              ? "text-slate-500"
              : unit.cashFlow >= 0
                ? "text-emerald-300"
                : "text-rose-300"
          }`}
        >
          <MetricLabel label="Flujo" help={HELP.cashFlow} />
          {unit.cashFlow === null ? "—" : formatMoney(unit.cashFlow, true)}
        </span>
      </div>
      <div className="mt-2 flex items-center justify-between gap-3 text-xs">
        <span className="truncate text-slate-400">{unit.coverageLabel}</span>
        <ExecutiveDashboardMetricHelp help={HELP.coverage} align="right" />
      </div>

      {unit.errorMessage && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-900/60 bg-rose-950/30 p-2.5">
          <p className="text-xs text-rose-200">{unit.errorMessage}</p>
          <Button
            size="xs"
            color="failure"
            aria-label={`Reintentar ${unit.name}`}
            onClick={unit.retry}
          >
            Reintentar
          </Button>
        </div>
      )}
    </article>
  );
}

function UnitDetail({
  unit,
  onClose,
}: {
  unit: ExecutiveUnitView;
  onClose: () => void;
}) {
  const displayReceivable = getDisplayReceivable(unit);
  const operationalMetric =
    unit.code === "BRANCHES"
      ? unit.mermaLossQuantity === null
        ? null
        : `${formatNumber(unit.mermaLossQuantity)} de merma registrada`
      : unit.inventoryQuantity === null
        ? null
        : unit.code === "EGG"
          ? "Inventario disponible"
          : `${formatNumber(unit.inventoryQuantity)} aves disponibles`;

  return (
    <section
      aria-label={`Resumen ejecutivo · ${unit.name}`}
      className="space-y-4 rounded-xl border border-blue-500/60 bg-slate-900/80 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span
            aria-hidden="true"
            className={`h-3 w-3 rounded-full ${UNIT_COLOR_CLASSES[unit.code]}`}
          />
          <h3 className="text-base font-semibold text-white">
            Resumen ejecutivo · {unit.name}
          </h3>
          <HealthBadge health={unit.health} />
          {unit.code === "BRANCHES" && (
            <span className="text-xs text-slate-400">
              La utilidad solo incluye pollo.
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Link
            to={`/business/${unit.slug}`}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500"
          >
            Abrir /business/{unit.slug} →
          </Link>
          <Button size="xs" color="gray" onClick={onClose}>
            Cerrar
          </Button>
        </div>
      </div>

      {unit.errorMessage && (
        <p className="rounded-lg border border-rose-900/60 bg-rose-950/30 p-3 text-xs text-rose-200">
          {unit.errorMessage}
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <DetailMetric
          label={getDisplayReceivableLabel(unit)}
          value={formatMoney(displayReceivable)}
          help={
            unit.code === "BRANCHES" ? HELP.pendingReceipt : HELP.receivable
          }
        />
        <DetailMetric
          label="Por pagar"
          value={formatMoney(unit.payable)}
          help={HELP.payable}
        />
        <DetailMetric
          label="Valor de inventario"
          value={formatMoney(unit.inventoryValue)}
          help={HELP.inventoryValue}
        />
        <DetailMetric
          label="Cobertura"
          value={formatPercent(unit.coveragePct)}
          help={HELP.coverage}
        />
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
          <h4 className="text-xs font-semibold text-slate-200">
            <MetricLabel
              label="Indicador operativo propio"
              help={
                unit.code === "BRANCHES"
                  ? HELP.branchesMerma
                  : unit.code === "EGG"
                    ? HELP.eggInventory
                    : HELP.chickenInventory
              }
              className="text-xs font-semibold text-slate-200"
            />
          </h4>
          <div className="mt-2 text-sm text-slate-300">
            {unit.code === "EGG" && unit.inventoryQuantity !== null ? (
              <EggQuantityDisplay
                totalPieces={unit.inventoryQuantity}
                className="text-sm"
              />
            ) : (
              (operationalMetric ?? (
                <span className="text-slate-500">Indicador no disponible</span>
              ))
            )}
          </div>
          {unit.agedPayableBalance !== null && unit.agedPayableBalance > 0 && (
            <p className="mt-2 text-xs text-amber-200">
              <MetricLabel
                label="Antigüedad mayor a 30 días"
                help={HELP.agedPayables}
                className="text-xs text-amber-200"
              />
              : {formatMoney(unit.agedPayableBalance)}. No confirma vencimiento
              contractual.
            </p>
          )}
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
          <h4 className="text-xs font-semibold text-slate-200">
            <MetricLabel
              label="Estado de la información"
              help={HELP.health}
              className="text-xs font-semibold text-slate-200"
            />
          </h4>
          <p className="mt-2 text-sm text-slate-300">{unit.coverageLabel}</p>
          {unit.bridge && (
            <p className="mt-2 text-xs text-slate-400">
              Ventas de contado {formatMoney(unit.bridge.ventasContado)} ·
              crédito {formatMoney(unit.bridge.ventasCredito)} · cobros{" "}
              {formatMoney(unit.bridge.cobros)}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function DetailMetric({
  label,
  value,
  help,
}: {
  label: string;
  value: string;
  help: ExecutiveDashboardMetricHelpData;
}) {
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
      <p>
        <MetricLabel label={label} help={help} />
      </p>
      <p className="mt-1 text-sm font-semibold text-white">{value}</p>
    </div>
  );
}

function ContributionPanel({
  units,
  metric,
  onMetricChange,
}: {
  units: ExecutiveUnitView[];
  metric: DashboardMetric;
  onMetricChange: (metric: DashboardMetric) => void;
}) {
  const getValue = (unit: ExecutiveUnitView) =>
    metric === "sales"
      ? unit.sales
      : metric === "profit"
        ? unit.profit
        : unit.cashFlow;
  const values = units.map(getValue);
  const maxValue = Math.max(
    ...values
      .filter((value): value is number => value !== null)
      .map((value) => Math.abs(value)),
    1,
  );
  const total = sumAvailable(values);
  const labels: Record<DashboardMetric, string> = {
    sales: "Ventas",
    profit: "Utilidad registrada",
    cash: "Flujo neto de caja",
  };
  const activeMetricHelp =
    metric === "sales"
      ? HELP.sales
      : metric === "profit"
        ? HELP.profit
        : HELP.cashFlow;

  return (
    <section className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-white">
            <span className="inline-flex items-center gap-1">
              Aporte de cada unidad al total
              <ExecutiveDashboardMetricHelp
                help={{
                  ...activeMetricHelp,
                  title: `Aporte de ${labels[metric].toLowerCase()} por unidad`,
                  note: `${activeMetricHelp.note ?? ""} Las barras escalan por magnitud; los valores negativos se muestran en rojo. Las sumas solo incluyen datos disponibles y pueden ser parciales.`,
                }}
              />
            </span>
          </h3>
          <p className="text-xs text-slate-400">
            Las cifras sin información se muestran aparte, no como cero.
          </p>
        </div>
        <div className="flex flex-wrap gap-1">
          {(
            [
              ["sales", "Ventas"],
              ["profit", "Utilidad"],
              ["cash", "Flujo caja"],
            ] as const
          ).map(([value, label]) => (
            <Button
              key={value}
              size="xs"
              color={metric === value ? "blue" : "gray"}
              aria-pressed={metric === value}
              onClick={() => onMetricChange(value)}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {units.map((unit) => {
          const value = getValue(unit);
          const width = value === null ? 0 : (Math.abs(value) / maxValue) * 100;
          return (
            <div key={unit.code} className="space-y-1.5">
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="font-medium text-slate-200">
                  {unit.name}
                  {metric === "profit" && unit.code === "BRANCHES" && (
                    <span className="ml-1 text-slate-500">(solo pollo)</span>
                  )}
                </span>
                <span
                  className={
                    value === null
                      ? "text-slate-500"
                      : value < 0
                        ? "text-rose-300"
                        : "font-semibold text-slate-100"
                  }
                >
                  {formatMoney(value)}
                </span>
              </div>
              <div
                className="h-3 overflow-hidden rounded-full border border-slate-800 bg-slate-950"
                aria-label={`Magnitud de ${labels[metric].toLowerCase()} para ${unit.name}`}
              >
                {value !== null && (
                  <div
                    className={`h-full rounded-full ${
                      value < 0 ? "bg-rose-400" : UNIT_COLOR_CLASSES[unit.code]
                    }`}
                    style={{ width: `${width}%` }}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3 text-xs">
        <span className="text-slate-400">
          Total disponible · {labels[metric]}
        </span>
        <span className="font-semibold text-white">
          {formatMoney(total.value)}
          {total.isPartial && (
            <span className="ml-2 font-normal text-amber-300">Parcial</span>
          )}
        </span>
      </div>
    </section>
  );
}

function AlertQueue({
  units,
  alerts,
}: {
  units: ExecutiveUnitView[];
  alerts: ReturnType<typeof useExecutiveDashboardData>["alerts"];
}) {
  return (
    <section className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-white">
          <span className="inline-flex items-center gap-1">
            Alertas del periodo
            <ExecutiveDashboardMetricHelp help={HELP.alerts} />
          </span>
        </h3>
        <Badge color={alerts.length > 0 ? "warning" : "success"}>
          {alerts.length} {alerts.length === 1 ? "alerta" : "alertas"}
        </Badge>
      </div>
      <p className="text-xs text-slate-400">
        Excepciones importantes en los datos disponibles de las unidades.
      </p>
      {alerts.length === 0 ? (
        <p className="rounded-lg border border-slate-800 bg-slate-950/50 p-3 text-xs text-slate-400">
          No hay alertas con la información disponible.
        </p>
      ) : (
        <ul className="space-y-2.5">
          {alerts.map((alert) => (
            <li
              key={alert.id}
              className="space-y-1 rounded-lg border border-slate-800 bg-slate-950/50 p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <Badge
                  color={alert.severity === "failure" ? "failure" : "warning"}
                >
                  {alert.unit}
                </Badge>
              </div>
              <p className="text-xs font-semibold text-slate-100">
                {alert.title}
              </p>
              <p className="text-xs text-slate-400">{alert.description}</p>
            </li>
          ))}
        </ul>
      )}
      {units.some((unit) => unit.health === "error") && (
        <p className="text-xs text-amber-200">
          Hay unidades con datos no disponibles; sus alertas podrían estar
          incompletas.
        </p>
      )}
    </section>
  );
}

function FinanceTable({ units }: { units: ExecutiveUnitView[] }) {
  const sales = sumAvailable(units.map((unit) => unit.sales));
  const profit = sumAvailable(units.map((unit) => unit.profit));
  const costs = sumAvailable(units.map((unit) => unit.cost));
  const expenses = sumAvailable(units.map((unit) => unit.expenses));
  const cash = sumAvailable(units.map((unit) => unit.cashBalance));
  const receivable = sumAvailable(
    units
      .filter((unit) => unit.code !== "BRANCHES")
      .map((unit) => unit.receivable),
  );
  const pendingReceipt = sumAvailable(
    units
      .filter((unit) => unit.code === "BRANCHES")
      .map((unit) => unit.pendingReceipt),
  );
  const payable = sumAvailable(units.map((unit) => unit.payable));
  const includesBranches = units.some((unit) => unit.code === "BRANCHES");
  const marginBase = sumAvailable(
    units.map((unit) =>
      getMarginBase(unit.code, unit.sales, unit.chickenSales),
    ),
  );
  const totalMargin = calculateMarginPct(profit.value, marginBase.value);
  const totals = [
    sales,
    profit,
    costs,
    expenses,
    cash,
    receivable,
    pendingReceipt,
    payable,
  ];
  const hasAvailableTotals = totals.some((total) => total.value !== null);
  const hasPartialTotals =
    includesBranches || totals.some((total) => total.isPartial);

  return (
    <section className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-white">
            <span className="inline-flex items-center gap-1">
              Tabla financiera consolidada por unidad
              <ExecutiveDashboardMetricHelp help={HELP.financeTable} />
            </span>
          </h2>
          <p className="text-xs text-slate-400">
            Los valores no disponibles se mantienen separados del cero.
          </p>
        </div>
        <Badge color="gray">MXN</Badge>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1100px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-700 text-[10px] tracking-wider text-slate-400 uppercase">
              <th className="py-2.5 pr-3 font-semibold">Unidad</th>
              <th className="px-2 py-2.5 text-right font-semibold">Ventas</th>
              <th className="px-2 py-2.5 text-right font-semibold">% part.</th>
              <th className="px-2 py-2.5 text-right font-semibold">Costo</th>
              <th className="px-2 py-2.5 text-right font-semibold">
                Gastos{includesBranches ? "*" : ""}
              </th>
              <th className="px-2 py-2.5 text-right font-semibold">
                Utilidad{includesBranches ? "*" : ""}
              </th>
              <th className="px-2 py-2.5 text-right font-semibold">Margen</th>
              <th className="px-2 py-2.5 text-right font-semibold">
                Caja actual
              </th>
              <th className="px-2 py-2.5 text-right font-semibold">
                Por cobrar
              </th>
              <th className="px-2 py-2.5 text-right font-semibold">
                Pendiente de recibir
              </th>
              <th className="px-2 py-2.5 text-right font-semibold">
                Por pagar
              </th>
              <th className="py-2.5 pl-3 font-semibold">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {units.map((unit) => {
              const share =
                unit.sales !== null && sales.value !== null && sales.value !== 0
                  ? (unit.sales / sales.value) * 100
                  : null;
              const margin = calculateMarginPct(
                unit.profit,
                getMarginBase(unit.code, unit.sales, unit.chickenSales),
              );
              return (
                <tr key={unit.code} className="hover:bg-slate-950/50">
                  <td className="py-3 pr-3 font-medium whitespace-nowrap text-slate-100">
                    <span className="inline-flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className={`h-2.5 w-2.5 rounded-full ${UNIT_COLOR_CLASSES[unit.code]}`}
                      />
                      {unit.name}
                    </span>
                  </td>
                  <td className="px-2 py-3 text-right font-medium tabular-nums">
                    {formatMoney(unit.sales)}
                  </td>
                  <td className="px-2 py-3 text-right text-slate-400 tabular-nums">
                    {formatPercent(share)}
                  </td>
                  <td className="px-2 py-3 text-right tabular-nums">
                    {formatMoney(unit.cost)}
                    {unit.code === "BRANCHES" && unit.cost !== null ? "*" : ""}
                  </td>
                  <td className="px-2 py-3 text-right tabular-nums">
                    {formatMoney(unit.expenses)}
                    {unit.code === "BRANCHES" && unit.expenses !== null
                      ? "*"
                      : ""}
                  </td>
                  <td className="px-2 py-3 text-right font-semibold text-emerald-300 tabular-nums">
                    {formatMoney(unit.profit)}
                    {unit.code === "BRANCHES" && unit.profit !== null
                      ? "*"
                      : ""}
                  </td>
                  <td className="px-2 py-3 text-right tabular-nums">
                    {formatPercent(margin)}
                  </td>
                  <td className="px-2 py-3 text-right tabular-nums">
                    {formatMoney(unit.cashBalance)}
                  </td>
                  <td className="px-2 py-3 text-right tabular-nums">
                    {formatMoney(unit.receivable)}
                  </td>
                  <td className="px-2 py-3 text-right tabular-nums">
                    {formatMoney(unit.pendingReceipt)}
                  </td>
                  <td className="px-2 py-3 text-right tabular-nums">
                    {formatMoney(unit.payable)}
                  </td>
                  <td className="py-3 pl-3 whitespace-nowrap">
                    <HealthBadge health={unit.health} />
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-slate-700 bg-slate-950/70 font-semibold text-slate-100">
              <td className="py-3 pr-3">TOTAL EMPRESA</td>
              <td className="px-2 py-3 text-right tabular-nums">
                {formatMoney(sales.value)}
              </td>
              <td className="px-2 py-3 text-right tabular-nums">
                {sales.value === null
                  ? "—"
                  : sales.isPartial
                    ? "Parcial"
                    : "100.0%"}
              </td>
              <td className="px-2 py-3 text-right tabular-nums">
                {formatMoney(costs.value)}
                {includesBranches && costs.value !== null ? "*" : ""}
              </td>
              <td className="px-2 py-3 text-right tabular-nums">
                {formatMoney(expenses.value)}
                {includesBranches && expenses.value !== null ? "*" : ""}
              </td>
              <td className="px-2 py-3 text-right text-emerald-300 tabular-nums">
                {formatMoney(profit.value)}
                {includesBranches && profit.value !== null ? "*" : ""}
              </td>
              <td className="px-2 py-3 text-right tabular-nums">
                {formatPercent(totalMargin)}
                {includesBranches && totalMargin !== null ? "*" : ""}
              </td>
              <td className="px-2 py-3 text-right tabular-nums">
                {formatMoney(cash.value)}
              </td>
              <td className="px-2 py-3 text-right tabular-nums">
                {formatMoney(receivable.value)}
              </td>
              <td className="px-2 py-3 text-right tabular-nums">
                {formatMoney(pendingReceipt.value)}
              </td>
              <td className="px-2 py-3 text-right tabular-nums">
                {formatMoney(payable.value)}
              </td>
              <td className="py-3 pl-3 text-xs font-normal text-slate-400">
                {!hasAvailableTotals
                  ? "Sin datos"
                  : hasPartialTotals
                    ? "Corte parcial"
                    : "Corte disponible"}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="text-xs text-slate-400">
        {includesBranches && (
          <>
            * En Sucursales, costos, gastos y utilidad corresponden solo a
            pollo. Los gastos totales son parciales porque no incluyen otros
            productos POS. El margen se calcula sobre ventas de pollo.{" "}
          </>
        )}
        La participación usa solo las unidades con ventas disponibles.
      </p>
    </section>
  );
}

function CashBridgePanel({ units }: { units: ExecutiveUnitView[] }) {
  const bridgeUnits = units.filter((unit) => unit.bridge);

  return (
    <section className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
      <div>
        <h3 className="text-sm font-semibold text-white">
          <span className="inline-flex items-center gap-1">
            Puente Ventas → Efectivo
            <ExecutiveDashboardMetricHelp help={HELP.cashBridge} />
          </span>
        </h3>
        <p className="text-xs text-slate-400">
          Disponible para unidades con ventas a crédito y conciliación de caja.
        </p>
      </div>
      {bridgeUnits.length === 0 ? (
        <p className="text-xs text-slate-500">
          No hay puentes disponibles para las unidades visibles.
        </p>
      ) : (
        <div className="space-y-4">
          {bridgeUnits.map((unit) => {
            const bridge = unit.bridge;
            if (!bridge) return null;
            return (
              <div
                key={unit.code}
                className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/50 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-semibold text-slate-100">
                    {unit.name}
                  </h4>
                  {bridge.cuadreDisponible &&
                  bridge.cuadreDiferencia !== null ? (
                    <Badge
                      color={
                        bridge.cuadreDiferencia === 0 ? "success" : "failure"
                      }
                    >
                      <span className="inline-flex items-center gap-1">
                        Diferencia {formatMoney(bridge.cuadreDiferencia)}
                        <ExecutiveDashboardMetricHelp
                          help={HELP.cashReconciliation}
                        />
                      </span>
                    </Badge>
                  ) : (
                    <Badge color="gray">
                      <span className="inline-flex items-center gap-1">
                        Cuadre no disponible
                        <ExecutiveDashboardMetricHelp
                          help={HELP.cashReconciliation}
                        />
                      </span>
                    </Badge>
                  )}
                </div>
                <BridgeMetric
                  label="Ventas de contado"
                  value={bridge.ventasContado}
                  help={HELP.cashSales}
                />
                <BridgeMetric
                  label="Ventas a crédito"
                  value={bridge.ventasCredito}
                  help={HELP.creditSales}
                />
                <BridgeMetric
                  label="Cobros"
                  value={bridge.cobros}
                  help={HELP.collections}
                />
                <BridgeMetric
                  label="Efectivo entrado"
                  value={bridge.efectivoEntrado}
                  help={HELP.cashReceived}
                />
                <BridgeMetric
                  label="Variación de cartera"
                  value={bridge.variacionCartera}
                  help={HELP.receivableChange}
                />
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function BridgeMetric({
  label,
  value,
  help,
}: {
  label: string;
  value: number | null;
  help?: ExecutiveDashboardMetricHelpData;
}) {
  return (
    <div className="flex items-center justify-between gap-3 text-xs">
      <span className="inline-flex items-center gap-1 text-slate-400">
        {label}
        {help && <ExecutiveDashboardMetricHelp help={help} align="left" />}
      </span>
      <span className="font-medium text-slate-100 tabular-nums">
        {formatMoney(value)}
      </span>
    </div>
  );
}

function LiquidityPanel({ units }: { units: ExecutiveUnitView[] }) {
  return (
    <section className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
      <div>
        <h3 className="text-sm font-semibold text-white">
          <span className="inline-flex items-center gap-1">
            Liquidez y cartera por unidad
            <ExecutiveDashboardMetricHelp help={HELP.liquidity} />
          </span>
        </h3>
        <p className="text-xs text-slate-400">
          Sucursales muestra ventas pendientes de recibir; las otras unidades
          muestran cuentas por cobrar.
        </p>
      </div>
      <div className="space-y-3">
        {units.map((unit) => (
          <div
            key={unit.code}
            className="rounded-lg border border-slate-800 bg-slate-950/50 p-3"
          >
            <div className="mb-2 flex items-center gap-2">
              <span
                aria-hidden="true"
                className={`h-2.5 w-2.5 rounded-full ${UNIT_COLOR_CLASSES[unit.code]}`}
              />
              <h4 className="text-xs font-semibold text-slate-100">
                {unit.name}
              </h4>
            </div>
            <BridgeMetric
              label="Caja actual"
              value={unit.cashBalance}
              help={HELP.cashBalance}
            />
            <BridgeMetric
              label={getDisplayReceivableLabel(unit)}
              value={getDisplayReceivable(unit)}
              help={
                unit.code === "BRANCHES" ? HELP.pendingReceipt : HELP.receivable
              }
            />
            <BridgeMetric
              label="Por pagar"
              value={unit.payable}
              help={HELP.payable}
            />
          </div>
        ))}
      </div>
    </section>
  );
}

function TrendChart({
  units,
  trend,
}: {
  units: ExecutiveUnitView[];
  trend: ReturnType<typeof useExecutiveDashboardData>["trend"];
}) {
  return (
    <section className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
      <div>
        <h2 className="text-sm font-semibold text-white">
          <span className="inline-flex items-center gap-1">
            Tendencia comparativa de ventas
            <ExecutiveDashboardMetricHelp help={HELP.trend} />
          </span>
        </h2>
        <p className="text-xs text-slate-400">
          Evolución semanal en MXN. Los periodos sin datos no se interpretan
          como ventas cero.
        </p>
      </div>
      {trend.length === 0 ? (
        <p className="rounded-lg border border-slate-800 bg-slate-950/50 p-4 text-xs text-slate-400">
          No hay puntos de tendencia disponibles para este periodo.
        </p>
      ) : (
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={trend}
              margin={{ top: 8, right: 12, bottom: 4, left: 8 }}
            >
              <CartesianGrid stroke="#334155" strokeDasharray="3 3" />
              <XAxis
                dataKey="period"
                tickFormatter={formatWeekLabel}
                stroke="#94a3b8"
                tick={{ fontSize: 11 }}
              />
              <YAxis
                stroke="#94a3b8"
                tick={{ fontSize: 11 }}
                tickFormatter={(value: number) =>
                  new Intl.NumberFormat("es-MX", {
                    notation: "compact",
                    maximumFractionDigits: 1,
                  }).format(value)
                }
              />
              <ChartTooltip
                labelFormatter={(label) => formatWeekLabel(String(label))}
                formatter={(value) => formatMoney(Number(value))}
                contentStyle={{
                  backgroundColor: "#0f172a",
                  borderColor: "#334155",
                  borderRadius: "0.5rem",
                  color: "#e2e8f0",
                }}
              />
              <Legend />
              {units.map((unit) => (
                <Line
                  key={unit.code}
                  type="monotone"
                  dataKey={unit.code}
                  name={unit.name}
                  stroke={UNIT_COLORS[unit.code]}
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  connectNulls={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
        {units.map((unit) => (
          <span key={unit.code} className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className={`h-2.5 w-2.5 rounded-full ${UNIT_COLOR_CLASSES[unit.code]}`}
            />
            <span className="text-slate-300">{unit.name}</span>
          </span>
        ))}
      </div>
    </section>
  );
}

function DataQualityPanel({ units }: { units: ExecutiveUnitView[] }) {
  return (
    <section className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
      <div>
        <h3 className="text-sm font-semibold text-white">
          <span className="inline-flex items-center gap-1">
            Cobertura y confiabilidad de datos
            <ExecutiveDashboardMetricHelp help={HELP.health} />
          </span>
        </h3>
        <p className="text-xs text-slate-400">
          Las fallas se muestran por unidad y no ocultan los demás resultados.
        </p>
      </div>
      <div className="space-y-4">
        {units.map((unit) => (
          <div key={unit.code} className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-200">
                {unit.name}
              </span>
              <HealthBadge health={unit.health} />
            </div>
            <p className="flex items-start gap-1 text-xs text-slate-400">
              <span>{unit.coverageLabel}</span>
              <ExecutiveDashboardMetricHelp
                help={HELP.coverage}
                align="right"
              />
            </p>
            {unit.coveragePct !== null && (
              <Progress
                color={
                  unit.coveragePct >= 90
                    ? "green"
                    : unit.coveragePct >= 60
                      ? "yellow"
                      : "red"
                }
                progress={Math.round(unit.coveragePct)}
                size="sm"
              />
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

function UnitSpecificMetrics({ units }: { units: ExecutiveUnitView[] }) {
  return (
    <section className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
      <div>
        <h3 className="text-sm font-semibold text-white">
          <span className="inline-flex items-center gap-1">
            Indicadores operativos propios
            <ExecutiveDashboardMetricHelp help={HELP.operationalOverview} />
          </span>
        </h3>
        <p className="text-xs text-slate-400">
          Cada unidad conserva su medida, sin forzar comparaciones entre
          productos distintos.
        </p>
      </div>
      <ul className="space-y-2">
        {units.map((unit) => (
          <li
            key={unit.code}
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950/50 p-3"
          >
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-200">
              {unit.name}
              <ExecutiveDashboardMetricHelp
                help={
                  unit.code === "BRANCHES"
                    ? HELP.branchesMerma
                    : unit.code === "EGG"
                      ? HELP.eggInventory
                      : HELP.chickenInventory
                }
              />
            </span>
            <span className="text-xs text-slate-400">
              {unit.code === "EGG" && unit.inventoryQuantity !== null ? (
                <EggQuantityDisplay
                  totalPieces={unit.inventoryQuantity}
                  className="text-xs"
                />
              ) : unit.code === "LIVE_CHICKEN" &&
                unit.inventoryQuantity !== null ? (
                `${formatNumber(unit.inventoryQuantity)} aves disponibles`
              ) : unit.code === "BRANCHES" &&
                unit.mermaLossQuantity !== null ? (
                `${formatNumber(unit.mermaLossQuantity)} de merma registrada`
              ) : (
                "Indicador no disponible"
              )}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function ExecutiveDashboardPage({
  allowedBusinesses,
}: {
  allowedBusinesses: BusinessType[];
}) {
  const [preset, setPreset] = useState<PeriodPreset>("7D");
  const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
  const [metric, setMetric] = useState<DashboardMetric>("sales");
  const [selectedUnitCode, setSelectedUnitCode] =
    useState<ExecutiveUnitCode | null>(null);
  const [showNotes, setShowNotes] = useState(false);
  const period = useMemo(() => getPeriodRange(preset), [preset]);
  const dashboard = useExecutiveDashboardData(allowedBusinesses, period);
  const preparationUnits = useMemo(
    () =>
      allowedBusinesses.flatMap((business) => {
        const name = PREPARATION_UNIT_NAMES[business];
        return name ? [name] : [];
      }),
    [allowedBusinesses],
  );
  const branchUnits = dashboard.units.filter(
    (unit) => unit.code === "BRANCHES",
  );
  const productUnits = dashboard.units.filter(
    (unit) => unit.code !== "BRANCHES",
  );
  const sales = sumAvailable(dashboard.units.map((unit) => unit.sales));
  const profit = sumAvailable(dashboard.units.map((unit) => unit.profit));
  const cash = sumAvailable(dashboard.units.map((unit) => unit.cashBalance));
  const cashFlow = sumAvailable(dashboard.units.map((unit) => unit.cashFlow));
  const receivable = sumAvailable(productUnits.map((unit) => unit.receivable));
  const pendingReceipt = sumAvailable(
    branchUnits.map((unit) => unit.pendingReceipt),
  );
  const payable = sumAvailable(dashboard.units.map((unit) => unit.payable));
  const previousSales = sumAvailable(
    dashboard.units.map((unit) => unit.previousSales),
  );
  const selectedUnit = dashboard.units.find(
    (unit) => unit.code === selectedUnitCode,
  );
  const loadedUnitCount = dashboard.units.filter(
    (unit) => unit.sales !== null,
  ).length;

  return (
    <main className="mx-auto max-w-7xl space-y-5 px-4 py-5 text-slate-100 sm:px-6">
      <header className="flex flex-col gap-4 border-b border-slate-800 pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <Badge color="gray" className="inline-flex">
            Panorama ejecutivo · Datos de la aplicación
          </Badge>
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            Panorama de la empresa
          </h1>
          <p className="text-sm text-slate-400">
            Consolidado de las unidades activas con acceso autorizado.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Selector de periodo"
            className="flex flex-wrap gap-1 rounded-lg border border-slate-800 bg-slate-950/70 p-1"
          >
            {PRESETS.map((item) => (
              <Button
                key={item.value}
                size="xs"
                color={preset === item.value ? "blue" : "gray"}
                aria-pressed={preset === item.value}
                onClick={() => setPreset(item.value)}
              >
                {item.label}
              </Button>
            ))}
          </div>
          <Button
            size="xs"
            color="gray"
            aria-expanded={showNotes}
            onClick={() => setShowNotes((value) => !value)}
          >
            Notas contables
          </Button>
          <Button
            size="xs"
            color="gray"
            onClick={dashboard.refetchAll}
            disabled={dashboard.isFetching}
          >
            {dashboard.isFetching ? "Actualizando…" : "Actualizar"}
          </Button>
        </div>
      </header>

      {showNotes && (
        <section className="space-y-2 rounded-xl border border-slate-700 bg-slate-900/70 p-4 text-xs text-slate-300">
          <h2 className="font-semibold text-white">
            Consideraciones de consolidación
          </h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              La utilidad registrada de Sucursales solo incluye pollo; los demás
              productos POS todavía no cuentan con costo en este resumen.
            </li>
            <li>
              Una sucursal sin reporte POS no se interpreta como una sucursal
              con venta cero.
            </li>
            <li>
              Las ventas entre unidades no se eliminan del consolidado en esta
              fase.
            </li>
          </ul>
        </section>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span className="inline-flex items-center gap-1">
          Mostrando: {formatPeriodComparison(period)}
          <ExecutiveDashboardMetricHelp help={HELP.period} align="left" />
        </span>
        <span className="inline-flex items-center gap-1 font-medium text-slate-200">
          Datos disponibles en {loadedUnitCount} de {dashboard.units.length}{" "}
          unidades activas
          <ExecutiveDashboardMetricHelp
            help={HELP.availableUnits}
            align="right"
          />
        </span>
      </div>

      <section
        aria-label="Indicadores consolidados"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5"
      >
        <article className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <p>
            <MetricLabel
              label="Ventas empresa"
              help={HELP.sales}
              className="text-xs font-medium tracking-wider text-slate-400 uppercase"
            />
          </p>
          <div className="mt-2 flex flex-wrap items-baseline gap-2">
            <p className="text-2xl font-semibold text-white tabular-nums">
              {formatMoney(sales.value, true)}
            </p>
            {sales.value === null ? (
              <Badge color="gray">Sin datos</Badge>
            ) : (
              sales.isPartial && <Badge color="warning">Parcial</Badge>
            )}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            {previousSales.value === null ? (
              <span className="text-xs text-slate-500">
                Comparativo anterior no disponible
              </span>
            ) : sales.isPartial || previousSales.isPartial ? (
              <span className="text-xs text-amber-300">
                Comparativo parcial
              </span>
            ) : (
              formatDelta(sales.value, previousSales.value)
            )}
            <span className="text-xs text-slate-500">
              {previousSales.value === null
                ? null
                : `Comparativo anterior: ${formatMoney(previousSales.value, true)}${previousSales.isPartial ? " · Parcial" : ""}`}
            </span>
          </div>
        </article>

        <article className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center justify-between gap-2">
            <p>
              <MetricLabel
                label={`Utilidad registrada${branchUnits.length > 0 ? "*" : ""}`}
                help={HELP.profit}
                className="text-xs font-medium tracking-wider text-slate-400 uppercase"
              />
            </p>
            {profit.value === null ? (
              <Badge color="gray">Sin datos</Badge>
            ) : (
              (profit.isPartial || branchUnits.length > 0) && (
                <Badge color="warning">Parcial</Badge>
              )
            )}
          </div>
          <p className="mt-2 text-2xl font-semibold text-emerald-300 tabular-nums">
            {formatMoney(profit.value, true)}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {branchUnits.length > 0
              ? "Sucursales solo incluye pollo."
              : "Utilidad de las unidades disponibles."}
          </p>
        </article>

        <article className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <p>
            <MetricLabel
              label="Efectivo en cajas"
              help={HELP.cashBalance}
              className="text-xs font-medium tracking-wider text-slate-400 uppercase"
            />
          </p>
          <p className="mt-2 text-2xl font-semibold text-white tabular-nums">
            {formatMoney(cash.value, true)}
          </p>
          <p
            className={`mt-1 text-xs ${
              cashFlow.value === null
                ? "text-slate-500"
                : cashFlow.value >= 0
                  ? "text-emerald-300"
                  : "text-rose-300"
            }`}
          >
            <MetricLabel
              label="Flujo del periodo"
              help={HELP.cashFlow}
              className="text-xs"
            />
            :{" "}
            {cashFlow.value === null
              ? "—"
              : `${cashFlow.value >= 0 ? "+" : ""}${formatMoney(cashFlow.value, true)}`}
            {cash.isPartial || cashFlow.isPartial ? " · Parcial" : ""}
          </p>
        </article>

        <article className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <div
            className={`grid gap-3 ${
              productUnits.length > 0 && branchUnits.length > 0
                ? "sm:grid-cols-2"
                : ""
            }`}
          >
            {productUnits.length > 0 && (
              <div>
                <p>
                  <MetricLabel
                    label="Cartera por cobrar"
                    help={HELP.receivable}
                    className="text-xs font-medium tracking-wider text-slate-400 uppercase"
                  />
                </p>
                <p className="mt-2 text-xl font-semibold text-white tabular-nums">
                  {formatMoney(receivable.value, true)}
                </p>
                {receivable.value === null ? (
                  <p className="mt-1 text-xs text-slate-500">Sin datos</p>
                ) : (
                  receivable.isPartial && (
                    <p className="mt-1 text-xs text-amber-300">Parcial</p>
                  )
                )}
              </div>
            )}
            {branchUnits.length > 0 && (
              <div>
                <p>
                  <MetricLabel
                    label="Remesas pendientes de recibir"
                    help={HELP.pendingReceipt}
                    className="text-xs font-medium tracking-wider text-slate-400 uppercase"
                  />
                </p>
                <p className="mt-2 text-xl font-semibold text-white tabular-nums">
                  {formatMoney(pendingReceipt.value, true)}
                </p>
                {pendingReceipt.value === null ? (
                  <p className="mt-1 text-xs text-slate-500">Sin datos</p>
                ) : (
                  pendingReceipt.isPartial && (
                    <p className="mt-1 text-xs text-amber-300">Parcial</p>
                  )
                )}
              </div>
            )}
            {productUnits.length === 0 && branchUnits.length === 0 && (
              <p className="text-xs text-slate-500">
                No hay saldos disponibles para mostrar.
              </p>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            <MetricLabel
              label="Por pagar"
              help={HELP.payable}
              className="text-xs text-slate-500"
            />
            : {formatMoney(payable.value, true)}
            {payable.isPartial ? " · Parcial" : ""}
          </p>
        </article>

        <article className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <p>
            <MetricLabel
              label="Alertas abiertas"
              help={HELP.alerts}
              className="text-xs font-medium tracking-wider text-slate-400 uppercase"
            />
          </p>
          <p
            className={`mt-2 text-2xl font-semibold tabular-nums ${
              dashboard.alerts.length > 0
                ? "text-amber-300"
                : "text-emerald-300"
            }`}
          >
            {dashboard.alerts.length}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {dashboard.alerts.length > 0
              ? "Excepciones para revisar"
              : "Sin alertas con los datos disponibles"}
          </p>
        </article>
      </section>

      <nav
        role="tablist"
        aria-label="Secciones del panorama"
        className="grid grid-cols-2 gap-x-5 gap-y-1 md:grid-cols-3 lg:flex lg:flex-nowrap lg:border-b lg:border-slate-800"
      >
        {TABS.map((tab) => (
          <button
            key={tab.value}
            id={`tab-${tab.value}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.value}
            aria-controls={`panel-${tab.value}`}
            className={`inline-flex w-full items-center border-b-2 bg-transparent px-0 pb-2.5 text-left text-sm transition-colors last:col-span-2 focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:outline-none md:last:col-span-1 lg:-mb-px lg:w-auto lg:shrink-0 lg:whitespace-nowrap ${
              activeTab === tab.value
                ? "border-blue-400 font-semibold text-white"
                : "border-slate-800 font-medium text-slate-400 hover:border-slate-600 hover:text-slate-200 lg:border-transparent"
            }`}
            onClick={() => setActiveTab(tab.value)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <section
        id="panel-overview"
        role="tabpanel"
        aria-labelledby="tab-overview"
        hidden={activeTab !== "overview"}
        className="space-y-5"
      >
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
              Desempeño por unidad de negocio
            </h2>
            <span className="text-xs text-slate-500">
              Selecciona una unidad para ver su desglose ejecutivo
            </span>
          </div>
          {dashboard.units.length === 0 ? (
            <p
              role="status"
              className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-sm text-slate-400"
            >
              No hay unidades activas disponibles para mostrar.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {dashboard.units.map((unit) => (
                <UnitCard
                  key={unit.code}
                  unit={unit}
                  totalSales={sales.value}
                  selected={selectedUnitCode === unit.code}
                  onSelect={() =>
                    setSelectedUnitCode((current) =>
                      current === unit.code ? null : unit.code,
                    )
                  }
                />
              ))}
            </div>
          )}
        </div>

        {selectedUnit && (
          <UnitDetail
            unit={selectedUnit}
            onClose={() => setSelectedUnitCode(null)}
          />
        )}

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-5">
          <div className="xl:col-span-3">
            <ContributionPanel
              units={dashboard.units}
              metric={metric}
              onMetricChange={setMetric}
            />
          </div>
          <div className="xl:col-span-2">
            <AlertQueue units={dashboard.units} alerts={dashboard.alerts} />
          </div>
        </div>

        {preparationUnits.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-slate-700 bg-slate-950/50 px-4 py-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span className="font-semibold text-slate-200">
                Unidades en preparación
              </span>
              {preparationUnits.map((unit) => (
                <Badge key={unit} color="gray">
                  {unit}
                </Badge>
              ))}
            </div>
            <span className="text-xs text-slate-500">
              No se incluyen cifras hasta contar con módulos activos.
            </span>
          </div>
        )}
      </section>

      <section
        id="panel-finance"
        role="tabpanel"
        aria-labelledby="tab-finance"
        hidden={activeTab !== "finance"}
        className="space-y-5"
      >
        {dashboard.units.length === 0 ? (
          activeTab === "finance" ? (
            <p
              role="status"
              className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-sm text-slate-400"
            >
              No hay información financiera disponible porque no hay unidades
              activas.
            </p>
          ) : null
        ) : (
          <>
            <FinanceTable units={dashboard.units} />
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <CashBridgePanel units={dashboard.units} />
              <LiquidityPanel units={dashboard.units} />
            </div>
          </>
        )}
      </section>

      <section
        id="panel-trends"
        role="tabpanel"
        aria-labelledby="tab-trends"
        hidden={activeTab !== "trends"}
        className="space-y-5"
      >
        {activeTab === "trends" &&
          (dashboard.units.length === 0 ? (
            <p
              role="status"
              className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-sm text-slate-400"
            >
              No hay tendencias ni cobertura disponibles porque no hay unidades
              activas.
            </p>
          ) : (
            <>
              <TrendChart units={dashboard.units} trend={dashboard.trend} />
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <DataQualityPanel units={dashboard.units} />
                <UnitSpecificMetrics units={dashboard.units} />
              </div>
            </>
          ))}
      </section>
    </main>
  );
}
