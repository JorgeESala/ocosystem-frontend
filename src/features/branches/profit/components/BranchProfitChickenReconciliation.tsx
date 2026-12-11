import { useEffect, useMemo, useState } from "react";
import {
  Button,
  Select,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeadCell,
  TableRow,
  ToggleSwitch,
  Tooltip,
} from "flowbite-react";
import { Link } from "react-router-dom";
import {
  HiCheckCircle,
  HiChevronDown,
  HiChevronRight,
  HiExclamationCircle,
  HiInformationCircle,
} from "react-icons/hi";
import { InfoTip } from "@/components/InfoTip";
import { formatMXN } from "@/utils/moneyNumbers";
import { formatHumanDate } from "@/utils/date.utils";
import type {
  ChickenReconciliationBranchDTO,
  ChickenReconciliationDailyDTO,
  ChickenReconciliationReportDTO,
  ChickenReconciliationStatus,
} from "../types";
import {
  aggregateReconciliation,
  filterDailyRows,
  firstComparableBranch,
  reconciliationVariancePct,
  sortReconciliationBranches,
} from "../utils/chicken-reconciliation";

interface Props {
  slug: string;
  report: ChickenReconciliationReportDTO | null;
  scopeLabel: string;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

type Tone = "ok" | "warning" | "danger" | "info" | "muted";
type DetailTab = "branch" | "daily";

const toneChip: Record<Tone, string> = {
  ok: "border-emerald-700/60 bg-emerald-950/50 text-emerald-200",
  warning: "border-amber-700/60 bg-amber-950/50 text-amber-200",
  danger: "border-rose-700/60 bg-rose-950/50 text-rose-200",
  info: "border-cyan-700/60 bg-cyan-950/50 text-cyan-200",
  muted: "border-slate-700/60 bg-slate-900/60 text-slate-300",
};

const toneNumber: Record<Tone, string> = {
  ok: "text-emerald-300",
  warning: "text-amber-300",
  danger: "text-rose-300",
  info: "text-cyan-300",
  muted: "text-slate-300",
};

const resolveTone = (
  status: ChickenReconciliationStatus,
  variancePct: number | null,
): Tone => {
  if (status === "DIFFERENCE") {
    return (variancePct ?? 0) >= 5 ? "danger" : "warning";
  }
  if (status === "INCOMPLETE") return "info";
  if (status === "MATCH") return "ok";
  return "muted";
};

const resolveMetricTone = (
  status: ChickenReconciliationStatus,
  variancePct: number | null,
  withinTolerance: boolean,
): Tone => {
  if (status !== "DIFFERENCE") return resolveTone(status, variancePct);
  if (withinTolerance) return "ok";
  return (variancePct ?? 0) >= 5 ? "danger" : "warning";
};

const resolveDailyMetric = (
  row: ChickenReconciliationDailyDTO,
): { variancePct: number | null; tone: Tone } => {
  if (row.status !== "DIFFERENCE") {
    const variancePct = row.quantityVariancePct ?? row.salesVariancePct;
    return { variancePct, tone: resolveTone(row.status, variancePct) };
  }

  const salesWithin = (row.salesVariancePct ?? 0) <= 1;
  const maxQuantity = Math.max(row.posQuantity, row.batchQuantity);
  const quantityTolerance = Math.max(1, maxQuantity * 0.01);
  const quantityWithin =
    row.quantityDiff == null || Math.abs(row.quantityDiff) <= quantityTolerance;
  const failingVariances = [
    salesWithin ? null : (row.salesVariancePct ?? 0),
    quantityWithin ? null : (row.quantityVariancePct ?? 0),
  ].filter((value): value is number => value != null);
  const variancePct =
    failingVariances.length > 0
      ? Math.max(...failingVariances)
      : (row.quantityVariancePct ?? row.salesVariancePct);

  return {
    variancePct,
    tone: resolveMetricTone(row.status, variancePct, false),
  };
};

const formatQuantity = (value: number) =>
  new Intl.NumberFormat("es-MX", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);

const formatSignedMoney = (value: number) => {
  if (Math.abs(value) < 0.01) return formatMXN(0);
  const sign = value > 0 ? "+" : "−";
  return `${sign}${formatMXN(Math.abs(value))}`;
};

const formatSignedQuantity = (value: number) => {
  if (Math.abs(value) < 0.5) return "0";
  const sign = value > 0 ? "+" : "−";
  return `${sign}${formatQuantity(Math.abs(value))}`;
};

const formatPct = (value: number | null) =>
  value == null ? "—" : `${value.toFixed(1)}%`;

const uploadReportLink = (slug: string, branchId: number) =>
  `/business/${slug}/reports?tab=importar&branch=${branchId}`;

const missingDatesOf = (branch: ChickenReconciliationBranchDTO): string[] =>
  branch.missingDates ?? [];

const formatMissingDates = (dates: string[]) => {
  const formatted = dates.map((date) => formatHumanDate(date, "short"));
  if (formatted.length <= 2) return formatted.join(", ");
  return `${formatted.slice(0, 2).join(", ")} +${formatted.length - 2}`;
};

const aggregateStatusLabel = (
  status: ChickenReconciliationStatus,
  hasSalesDifference: boolean,
  hasQuantityDifference: boolean,
  displayVariance: number | null,
): string => {
  if (status === "MATCH") return "Coincide";
  if (status === "INCOMPLETE") return "Incompleta";
  if (status === "NO_DATA") return "Sin datos";

  const pct = displayVariance == null ? "" : ` ${formatPct(displayVariance)}`;

  if (hasSalesDifference && hasQuantityDifference) {
    return `Diferencia en ventas y piezas${pct}`;
  }
  if (hasSalesDifference) return `Diferencia en ventas${pct}`;
  return `Diferencia en piezas${pct}`;
};

const ReconciliationIcon = ({ tone }: { tone: Tone }) => {
  if (tone === "ok") return <HiCheckCircle className="h-5 w-5" />;
  if (tone === "warning" || tone === "danger")
    return <HiExclamationCircle className="h-5 w-5" />;
  return <HiInformationCircle className="h-5 w-5" />;
};

const MetricCard = ({
  label,
  posLabel,
  posValue,
  batchLabel,
  batchValue,
  diff,
  variancePct,
  tone,
  info,
  formatValue,
  formatDiff,
}: {
  label: string;
  posLabel: string;
  posValue: number;
  batchLabel: string;
  batchValue: number;
  diff: number;
  variancePct: number | null;
  tone: Tone;
  info: string;
  formatValue: (value: number) => string;
  formatDiff: (value: number) => string;
}) => (
  <div className="rounded-2xl border border-slate-800 bg-slate-950/50 p-4">
    <div className="flex items-center justify-between gap-2">
      <p className="text-[10px] font-semibold tracking-[0.18em] text-slate-400 uppercase">
        {label}
      </p>
      <InfoTip title={label}>{info}</InfoTip>
    </div>
    <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
      <div>
        <p className="text-[10px] text-slate-500 uppercase">{posLabel}</p>
        <p className="mt-1 font-mono text-slate-100">{formatValue(posValue)}</p>
      </div>
      <div>
        <p className="text-[10px] text-slate-500 uppercase">{batchLabel}</p>
        <p className="mt-1 font-mono text-slate-100">
          {formatValue(batchValue)}
        </p>
      </div>
      <div>
        <p className="text-[10px] text-slate-500 uppercase">Diferencia</p>
        <p className={`mt-1 font-mono font-semibold ${toneNumber[tone]}`}>
          {formatDiff(diff)}
        </p>
        <p className={`text-[10px] ${toneNumber[tone]}`}>
          {formatPct(variancePct)}
        </p>
      </div>
    </div>
  </div>
);

const StatusChip = ({ tone, label }: { tone: Tone; label: string }) => (
  <span
    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold tracking-wide ${toneChip[tone]}`}
  >
    <ReconciliationIcon tone={tone} />
    {label}
  </span>
);

const BranchRow = ({
  slug,
  branch,
  tone,
  onOpenDaily,
}: {
  slug: string;
  branch: ChickenReconciliationBranchDTO;
  tone: Tone;
  onOpenDaily: () => void;
}) => (
  <TableRow className="bg-transparent">
    <TableCell className="min-w-44">
      <p className="font-medium text-white">{branch.branchName}</p>
      <p className="text-[11px] text-slate-500">
        Reportes {branch.daysWithPosReport}/{branch.expectedDays} días
      </p>
      {missingDatesOf(branch).length > 0 && (
        <p
          className="mt-0.5 text-[10px] font-semibold text-amber-300"
          title={`Días sin reporte: ${missingDatesOf(branch)
            .map((date) => formatHumanDate(date, "long"))
            .join(", ")}`}
        >
          ⚠ {missingDatesOf(branch).length === 1 ? "Falta" : "Faltan"}{" "}
          {formatMissingDates(missingDatesOf(branch))}
          {" · "}
          <Link
            to={uploadReportLink(slug, branch.branchId)}
            className="underline decoration-dotted underline-offset-2 hover:text-amber-200"
          >
            Subir
          </Link>
        </p>
      )}
    </TableCell>
    <TableCell className="text-right font-mono text-slate-300">
      {formatMXN(branch.posSales)}
    </TableCell>
    <TableCell className="text-right font-mono text-slate-300">
      {formatMXN(branch.batchSales)}
    </TableCell>
    <TableCell
      className={`text-right font-mono font-semibold ${toneNumber[tone]}`}
    >
      {formatSignedMoney(branch.salesDiff)}
    </TableCell>
    <TableCell className="text-right font-mono text-slate-300">
      {formatQuantity(branch.posQuantity)}
    </TableCell>
    <TableCell className="text-right font-mono text-slate-300">
      {formatQuantity(branch.batchQuantity)}
    </TableCell>
    <TableCell
      className={`text-right font-mono font-semibold ${toneNumber[tone]}`}
    >
      {formatSignedQuantity(branch.quantityDiff)}
    </TableCell>
    <TableCell>
      <div className="flex flex-col items-start gap-1">
        <StatusChip
          tone={tone}
          label={
            branch.status === "MATCH"
              ? "Coincide"
              : branch.status === "INCOMPLETE"
                ? "Incompleta"
                : branch.status === "NO_DATA"
                  ? "Sin datos"
                  : formatPct(branch.variancePct)
          }
        />
        {branch.status === "DIFFERENCE" && (
          <button
            type="button"
            onClick={onOpenDaily}
            className="text-[11px] text-cyan-300 underline decoration-dotted hover:text-cyan-200"
          >
            Ver días
          </button>
        )}
      </div>
    </TableCell>
  </TableRow>
);

const BranchCard = ({
  slug,
  branch,
  tone,
  onOpenDaily,
}: {
  slug: string;
  branch: ChickenReconciliationBranchDTO;
  tone: Tone;
  onOpenDaily: () => void;
}) => (
  <article className="rounded-2xl border border-slate-800 bg-slate-950/50 p-4">
    <div className="flex items-start justify-between gap-2">
      <div>
        <p className="font-semibold text-white">{branch.branchName}</p>
        <p className="text-[11px] text-slate-500">
          Reportes {branch.daysWithPosReport}/{branch.expectedDays} días
        </p>
        {missingDatesOf(branch).length > 0 && (
          <p
            className="mt-0.5 text-[10px] font-semibold text-amber-300"
            title={`Días sin reporte: ${missingDatesOf(branch)
              .map((date) => formatHumanDate(date, "long"))
              .join(", ")}`}
          >
            ⚠ {missingDatesOf(branch).length === 1 ? "Falta" : "Faltan"}{" "}
            {formatMissingDates(missingDatesOf(branch))}
            {" · "}
            <Link
              to={uploadReportLink(slug, branch.branchId)}
              className="underline decoration-dotted underline-offset-2 hover:text-amber-200"
            >
              Subir
            </Link>
          </p>
        )}
      </div>
      <StatusChip
        tone={tone}
        label={
          branch.status === "MATCH"
            ? "Coincide"
            : branch.status === "INCOMPLETE"
              ? "Incompleta"
              : branch.status === "NO_DATA"
                ? "Sin datos"
                : formatPct(branch.variancePct)
        }
      />
    </div>
    <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
      <div>
        <p className="text-[10px] text-slate-500 uppercase">Ventas reporte</p>
        <p className="font-mono text-slate-200">{formatMXN(branch.posSales)}</p>
      </div>
      <div>
        <p className="text-[10px] text-slate-500 uppercase">Ventas remesas</p>
        <p className="font-mono text-slate-200">
          {formatMXN(branch.batchSales)}
        </p>
      </div>
      <div>
        <p className="text-[10px] text-slate-500 uppercase">Matados</p>
        <p className="font-mono text-slate-200">
          {formatQuantity(branch.posQuantity)}
        </p>
      </div>
      <div>
        <p className="text-[10px] text-slate-500 uppercase">Vendidos</p>
        <p className="font-mono text-slate-200">
          {formatQuantity(branch.batchQuantity)}
        </p>
      </div>
      <div>
        <p className="text-[10px] text-slate-500 uppercase">Dif. ventas</p>
        <p className={`font-mono font-semibold ${toneNumber[tone]}`}>
          {formatSignedMoney(branch.salesDiff)}
        </p>
      </div>
      <div>
        <p className="text-[10px] text-slate-500 uppercase">Dif. piezas</p>
        <p className={`font-mono font-semibold ${toneNumber[tone]}`}>
          {formatSignedQuantity(branch.quantityDiff)}
        </p>
      </div>
    </div>
    {branch.status === "DIFFERENCE" && (
      <button
        type="button"
        onClick={onOpenDaily}
        className="mt-3 text-[11px] text-cyan-300 underline decoration-dotted hover:text-cyan-200"
      >
        Ver detalle por día
      </button>
    )}
  </article>
);

export default function BranchProfitChickenReconciliation({
  slug,
  report,
  scopeLabel,
  isLoading,
  isError,
  onRetry,
}: Props) {
  const [expanded, setExpanded] = useState<boolean | null>(null);
  const [tab, setTab] = useState<DetailTab>("branch");
  const [selectedBranchId, setSelectedBranchId] = useState<number | null>(null);
  const [onlyDifferences, setOnlyDifferences] = useState(true);

  const branches = useMemo(
    () => sortReconciliationBranches(report?.branches ?? []),
    [report],
  );
  const aggregate = useMemo(
    () => aggregateReconciliation(report?.branches ?? []),
    [report],
  );
  const missingBranches = useMemo(
    () => branches.filter((branch) => missingDatesOf(branch).length > 0),
    [branches],
  );
  const missingTotal = useMemo(
    () =>
      missingBranches.reduce(
        (total, branch) => total + missingDatesOf(branch).length,
        0,
      ),
    [missingBranches],
  );
  const hasMissingReports = missingBranches.length > 0;
  const firstMissingBranch = missingBranches[0] ?? null;
  const salesVariance = useMemo(
    () =>
      reconciliationVariancePct(
        aggregate.totalPosSales,
        aggregate.totalBatchSales,
      ),
    [aggregate],
  );
  const quantityVariance = useMemo(
    () =>
      reconciliationVariancePct(
        aggregate.totalPosQuantity,
        aggregate.totalBatchQuantity,
      ),
    [aggregate],
  );
  const tone = resolveTone(aggregate.status, aggregate.maxVariancePct);
  const quantityTolerance = Math.max(
    1,
    Math.max(aggregate.totalPosQuantity, aggregate.totalBatchQuantity) * 0.01,
  );
  const quantityTone = resolveMetricTone(
    aggregate.status,
    quantityVariance,
    Math.abs(aggregate.quantityDiff) <= quantityTolerance,
  );
  const salesTone = resolveMetricTone(
    aggregate.status,
    salesVariance,
    salesVariance <= 1,
  );
  const autoExpanded =
    aggregate.status === "DIFFERENCE" ||
    aggregate.status === "INCOMPLETE" ||
    hasMissingReports;
  const isExpanded = expanded ?? autoExpanded;

  const selectedBranch = useMemo(
    () => firstComparableBranch(branches, selectedBranchId),
    [branches, selectedBranchId],
  );

  useEffect(() => {
    if (selectedBranch && selectedBranch.branchId !== selectedBranchId) {
      setSelectedBranchId(selectedBranch.branchId);
    }
  }, [selectedBranch, selectedBranchId]);

  useEffect(() => {
    if (window.location.hash !== "#conciliacion-pollo") return;
    document
      .getElementById("conciliacion-pollo")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  if (isLoading && !report) {
    return (
      <section
        id="conciliacion-pollo"
        className="rounded-3xl border border-slate-700/80 bg-slate-950/70 p-5"
      >
        <div className="flex items-center gap-3 text-slate-300">
          <Spinner size="sm" />
          <p className="text-sm">
            Comparando Subir reporte contra Entradas y Ventas…
          </p>
        </div>
      </section>
    );
  }

  if (isError && !report) {
    return (
      <section
        id="conciliacion-pollo"
        className="rounded-3xl border border-amber-900/60 bg-amber-950/30 p-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-amber-100">
              No se pudo cargar la conciliación de pollo
            </p>
            <p className="text-xs text-amber-200/80">
              El reporte de ganancias sigue disponible.
            </p>
          </div>
          <Button size="xs" color="warning" onClick={onRetry}>
            Reintentar
          </Button>
        </div>
      </section>
    );
  }

  if (!report || report.branches.length === 0) {
    return (
      <section
        id="conciliacion-pollo"
        className="rounded-3xl border border-slate-700/80 bg-slate-950/70 p-5"
      >
        <h3 className="text-base font-semibold text-white">
          Conciliación de pollo
        </h3>
        <p className="mt-1 text-sm text-slate-400">
          No hay ventas de pollo en el periodo para las sucursales
          seleccionadas.
        </p>
      </section>
    );
  }

  const hasBranchSalesDifference = branches.some(
    (branch) =>
      branch.status === "DIFFERENCE" && (branch.salesVariancePct ?? 0) > 1,
  );
  const hasBranchQuantityDifference = branches.some((branch) => {
    if (branch.status !== "DIFFERENCE") return false;
    const maxQuantity = Math.max(branch.posQuantity, branch.batchQuantity);
    const tolerance = Math.max(1, maxQuantity * 0.01);
    return Math.abs(branch.quantityDiff) > tolerance;
  });
  const statusLabel = aggregateStatusLabel(
    aggregate.status,
    hasBranchSalesDifference,
    hasBranchQuantityDifference,
    aggregate.maxVariancePct,
  );
  const branchIssues = [
    aggregate.branchesWithDifference > 0
      ? `${aggregate.branchesWithDifference} con diferencia`
      : null,
    aggregate.branchesIncomplete > 0
      ? `${aggregate.branchesIncomplete} incompleta${aggregate.branchesIncomplete === 1 ? "" : "s"}`
      : null,
    missingBranches.length > 0
      ? `${missingBranches.length} con reporte faltante`
      : null,
  ].filter(Boolean);
  const dailyRows = filterDailyRows(
    selectedBranch?.daily ?? [],
    onlyDifferences,
  );
  const missingLabel =
    missingTotal === 1 ? "Falta 1 reporte" : `Faltan ${missingTotal} reportes`;

  return (
    <section
      id="conciliacion-pollo"
      aria-live="polite"
      className="scroll-mt-24 rounded-3xl border border-slate-700/80 bg-slate-950/70 p-5"
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="flex min-w-0 gap-3">
          <span className={`mt-0.5 ${toneNumber[tone]}`}>
            <ReconciliationIcon tone={tone} />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold text-white">
                Conciliación de pollo
              </h3>
              <StatusChip tone={tone} label={statusLabel} />
              {hasMissingReports && (
                <StatusChip tone="warning" label={missingLabel} />
              )}
              {isError && (
                <span className="text-[11px] text-amber-300">
                  Datos sin actualizar
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-slate-400">
              Subir reporte vs Entradas y Ventas · {scopeLabel}
            </p>
            {branchIssues.length > 0 && (
              <p className="mt-1 text-xs text-slate-500">
                {branchIssues.join(" · ")}
                {aggregate.branchesMatch > 0
                  ? ` · ${aggregate.branchesMatch} coinciden`
                  : ""}
              </p>
            )}
            {hasMissingReports && (
              <div className="mt-2 rounded-xl border border-amber-900/60 bg-amber-950/30 px-3 py-2 text-xs text-amber-100">
                <p className="font-semibold">
                  {missingTotal === 1 && firstMissingBranch
                    ? `Falta el reporte POS del ${formatHumanDate(
                        missingDatesOf(firstMissingBranch)[0],
                        "long",
                      )} en ${firstMissingBranch.branchName}.`
                    : `Faltan ${missingTotal} reportes POS en ${missingBranches.length} ${
                        missingBranches.length === 1 ? "sucursal" : "sucursales"
                      }.`}
                </p>
                <p className="mt-0.5 text-amber-200/80">
                  Las remesas de esos días no se incluyen en la comparación.{" "}
                  {missingTotal === 1 && firstMissingBranch ? (
                    <Link
                      to={uploadReportLink(slug, firstMissingBranch.branchId)}
                      className="font-semibold underline decoration-dotted underline-offset-2 hover:text-white"
                    >
                      Subir reporte
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        if (!firstMissingBranch) return;
                        setSelectedBranchId(firstMissingBranch.branchId);
                        setTab("daily");
                        setExpanded(true);
                      }}
                      className="font-semibold underline decoration-dotted underline-offset-2 hover:text-white"
                    >
                      Ver faltantes
                    </button>
                  )}
                </p>
              </div>
            )}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Link
            to={`/business/${slug}/reports?tab=importar`}
            className="text-xs font-semibold text-cyan-300 hover:text-cyan-200"
          >
            Subir reporte
          </Link>
          <Link
            to={`/business/${slug}/salesAndBatches`}
            className="text-xs font-semibold text-cyan-300 hover:text-cyan-200"
          >
            Entradas y Ventas
          </Link>
          <Button
            size="xs"
            color="gray"
            onClick={() => setExpanded((current) => !(current ?? autoExpanded))}
            aria-expanded={isExpanded}
          >
            {isExpanded ? (
              <HiChevronDown className="mr-1 h-4 w-4" />
            ) : (
              <HiChevronRight className="mr-1 h-4 w-4" />
            )}
            {isExpanded ? "Ocultar" : "Ver detalle"}
          </Button>
        </div>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <MetricCard
          label="Pollos (pzas)"
          posLabel="Matados"
          posValue={aggregate.totalPosQuantity}
          batchLabel="Vendidos"
          batchValue={aggregate.totalBatchQuantity}
          diff={aggregate.quantityDiff}
          variancePct={quantityVariance}
          tone={quantityTone}
          info="Matados: piezas registradas en la categoría Matados de Subir reporte. Vendidos: pollos capturados en las ventas de remesa de Entradas y Ventas."
          formatValue={formatQuantity}
          formatDiff={formatSignedQuantity}
        />
        <MetricCard
          label="Ventas de pollo"
          posLabel="Reporte"
          posValue={aggregate.totalPosSales}
          batchLabel="Remesas"
          batchValue={aggregate.totalBatchSales}
          diff={aggregate.salesDiff}
          variancePct={salesVariance}
          tone={salesTone}
          info="Ventas de pollo de la categoría Pollo de Subir reporte contra el total vendido en las remesas del periodo."
          formatValue={formatMXN}
          formatDiff={formatSignedMoney}
        />
      </div>

      {isExpanded && (
        <div className="mt-4 border-t border-slate-800 pt-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="inline-flex rounded-xl border border-slate-700 bg-slate-900/60 p-1">
              <button
                type="button"
                onClick={() => setTab("branch")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  tab === "branch"
                    ? "bg-slate-700 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Por sucursal
              </button>
              <button
                type="button"
                onClick={() => setTab("daily")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  tab === "daily"
                    ? "bg-slate-700 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Por día
              </button>
            </div>
            {tab === "daily" && (
              <div className="flex flex-wrap items-center gap-3">
                {branches.length > 1 && (
                  <Select
                    sizing="sm"
                    value={selectedBranch?.branchId ?? ""}
                    onChange={(event) =>
                      setSelectedBranchId(Number(event.target.value))
                    }
                  >
                    {branches.map((branch) => (
                      <option key={branch.branchId} value={branch.branchId}>
                        {branch.branchName}
                      </option>
                    ))}
                  </Select>
                )}
                <ToggleSwitch
                  checked={onlyDifferences}
                  label="Solo diferencias de datos"
                  onChange={setOnlyDifferences}
                />
              </div>
            )}
          </div>

          {tab === "branch" ? (
            <>
              <div className="mt-3 hidden overflow-x-auto rounded-2xl border border-slate-800 md:block">
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableHeadCell rowSpan={2}>Sucursal</TableHeadCell>
                      <TableHeadCell colSpan={3} className="text-center">
                        Ventas ($)
                      </TableHeadCell>
                      <TableHeadCell colSpan={3} className="text-center">
                        Pollos (pzas)
                      </TableHeadCell>
                      <TableHeadCell rowSpan={2}>Estado</TableHeadCell>
                    </TableRow>
                    <TableRow>
                      <TableHeadCell className="text-right">
                        Reporte
                      </TableHeadCell>
                      <TableHeadCell className="text-right">
                        Remesas
                      </TableHeadCell>
                      <TableHeadCell className="text-right">Dif.</TableHeadCell>
                      <TableHeadCell className="text-right">
                        Matados
                      </TableHeadCell>
                      <TableHeadCell className="text-right">
                        Vendidos
                      </TableHeadCell>
                      <TableHeadCell className="text-right">Dif.</TableHeadCell>
                    </TableRow>
                  </TableHead>
                  <TableBody className="divide-y divide-slate-800">
                    {branches.map((branch) => (
                      <BranchRow
                        key={branch.branchId}
                        slug={slug}
                        branch={branch}
                        tone={resolveTone(branch.status, branch.variancePct)}
                        onOpenDaily={() => {
                          setSelectedBranchId(branch.branchId);
                          setTab("daily");
                          setExpanded(true);
                        }}
                      />
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div className="mt-3 grid gap-3 md:hidden">
                {branches.map((branch) => (
                  <BranchCard
                    key={branch.branchId}
                    slug={slug}
                    branch={branch}
                    tone={resolveTone(branch.status, branch.variancePct)}
                    onOpenDaily={() => {
                      setSelectedBranchId(branch.branchId);
                      setTab("daily");
                      setExpanded(true);
                    }}
                  />
                ))}
              </div>
            </>
          ) : (
            <>
              {selectedBranch && missingDatesOf(selectedBranch).length > 0 && (
                <div className="mt-3 rounded-2xl border border-amber-900/60 bg-amber-950/30 p-3">
                  <p className="text-xs font-semibold text-amber-100">
                    Días sin reporte POS
                  </p>
                  <ul className="mt-1 space-y-1">
                    {missingDatesOf(selectedBranch).map((date) => (
                      <li
                        key={date}
                        className="flex flex-wrap items-center justify-between gap-2 text-xs text-amber-200/90"
                      >
                        <span>{formatHumanDate(date, "long")}</span>
                        <Link
                          to={uploadReportLink(slug, selectedBranch.branchId)}
                          className="font-semibold underline decoration-dotted underline-offset-2 hover:text-white"
                        >
                          Subir reporte
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-1 text-[11px] text-amber-200/70">
                    Las remesas de estos días no se incluyen en la comparación.
                  </p>
                </div>
              )}
              {selectedBranch && (
                <div className="mt-3 overflow-x-auto rounded-2xl border border-slate-800">
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableHeadCell>Fecha</TableHeadCell>
                        <TableHeadCell className="text-right">
                          Reporte $
                        </TableHeadCell>
                        <TableHeadCell className="text-right">
                          Remesas $
                        </TableHeadCell>
                        <TableHeadCell className="text-right">
                          Dif. $
                        </TableHeadCell>
                        <TableHeadCell className="text-right">
                          Matados
                        </TableHeadCell>
                        <TableHeadCell className="text-right">
                          Vendidos
                        </TableHeadCell>
                        <TableHeadCell className="text-right">
                          Dif. pzas
                        </TableHeadCell>
                        <TableHeadCell>Estado</TableHeadCell>
                      </TableRow>
                    </TableHead>
                    <TableBody className="divide-y divide-slate-800">
                      {dailyRows.map((row) => {
                        const dailyMetric = resolveDailyMetric(row);
                        const rowTone = dailyMetric.tone;
                        return (
                          <TableRow key={row.date}>
                            <TableCell className="whitespace-nowrap text-slate-200">
                              {formatHumanDate(row.date, "short")}
                            </TableCell>
                            <TableCell className="text-right font-mono text-slate-300">
                              {formatMXN(row.posSales)}
                            </TableCell>
                            <TableCell className="text-right font-mono text-slate-300">
                              {formatMXN(row.batchSales)}
                            </TableCell>
                            <TableCell
                              className={`text-right font-mono font-semibold ${toneNumber[rowTone]}`}
                            >
                              {row.salesDiff == null
                                ? "—"
                                : formatSignedMoney(row.salesDiff)}
                            </TableCell>
                            <TableCell className="text-right font-mono text-slate-300">
                              {formatQuantity(row.posQuantity)}
                            </TableCell>
                            <TableCell className="text-right font-mono text-slate-300">
                              {formatQuantity(row.batchQuantity)}
                            </TableCell>
                            <TableCell
                              className={`text-right font-mono font-semibold ${toneNumber[rowTone]}`}
                            >
                              {row.quantityDiff == null
                                ? "—"
                                : formatSignedQuantity(row.quantityDiff)}
                            </TableCell>
                            <TableCell>
                              {row.posReported ? (
                                <StatusChip
                                  tone={rowTone}
                                  label={
                                    row.status === "MATCH"
                                      ? "Coincide"
                                      : formatPct(dailyMetric.variancePct)
                                  }
                                />
                              ) : (
                                <span
                                  className="inline-flex rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] font-semibold text-slate-300"
                                  title="No se incluye en la comparación"
                                >
                                  Sin reporte POS · excluido
                                </span>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                  {dailyRows.length === 0 && (
                    <p className="px-4 py-6 text-center text-sm text-slate-400">
                      No hay días con diferencia para esta sucursal.
                    </p>
                  )}
                </div>
              )}
              <p className="mt-2 text-[11px] text-slate-500">
                Los días sin reporte POS se muestran siempre y no se incluyen en
                la comparación.
              </p>
            </>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
            <Tooltip content="La comparación excluye remesas de días sin reporte POS para no inflar la diferencia.">
              <span className="cursor-help underline decoration-dotted">
                Cómo se calcula
              </span>
            </Tooltip>
            <span>·</span>
            <Link
              to={`/business/${slug}/reports?tab=importar`}
              className="text-cyan-300 hover:text-cyan-200"
            >
              Revisar Subir reporte
            </Link>
            <span>·</span>
            <Link
              to={`/business/${slug}/salesAndBatches`}
              className="text-cyan-300 hover:text-cyan-200"
            >
              Revisar Entradas y Ventas
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
