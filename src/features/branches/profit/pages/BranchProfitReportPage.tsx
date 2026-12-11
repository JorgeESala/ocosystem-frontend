import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  Alert,
  Button,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeadCell,
  TableRow,
} from "flowbite-react";
import { HiQuestionMarkCircle } from "react-icons/hi";
import { useReportBranches } from "@/features/branches/branch/reportBranches.queries";
import ExcludedBranchesNote from "@/components/ExcludedBranchesNote";
import { formatDateRange, getLastDays } from "@/utils/date.utils";
import { formatMXN } from "@/utils/moneyNumbers";
import BranchProfitChickenReconciliation from "../components/BranchProfitChickenReconciliation";
import BranchProfitEmptyState from "../components/BranchProfitEmptyState";
import BranchProfitFilters from "../components/BranchProfitFilters";
import BranchProfitSummary from "../components/BranchProfitSummary";
import { parseScopeParams } from "@/utils/scopeParams";
import {
  useBranchProfitReport,
  useChickenReconciliation,
} from "../api/branch-profit.queries";
import { usePendingCashReceipts } from "@/features/branches/cash-receipts/api/cashReceipts.queries";
import type { BranchProfitFilters as BranchProfitFiltersDTO } from "../types";
import { buildBranchProfitSummary } from "../utils/profit-summary";
import {
  buildProfitScopeParams,
  deserializeProfitFilters,
  profitFiltersStorageKey,
  serializeProfitFilters,
} from "../utils/profitFiltersStorage";

const formatNumber = (value: number) =>
  new Intl.NumberFormat("es-MX", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);

export default function BranchProfitReportPage() {
  const { slug } = useParams();
  const defaultRange = useMemo(() => getLastDays(7), []);
  const {
    branches,
    excluded,
    isLoading: loadingBranches,
  } = useReportBranches();
  const [selectedBranchIds, setSelectedBranchIds] = useState<number[]>([]);
  const [startDate, setStartDate] = useState<Date | null>(defaultRange.start);
  const [endDate, setEndDate] = useState<Date | null>(defaultRange.end);
  const [activeFilters, setActiveFilters] =
    useState<BranchProfitFiltersDTO | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const scopeInitialized = useRef(false);
  const filtersStorageKey = profitFiltersStorageKey(slug);

  useEffect(() => {
    if (scopeInitialized.current || loadingBranches) return;
    scopeInitialized.current = true;
    const branchIds = branches.map((branch) => branch.id);
    const scope = parseScopeParams(searchParams, branchIds);
    const filters: BranchProfitFiltersDTO | null =
      scope.branchIds.length > 0 && scope.start && scope.end
        ? {
            branchIds: scope.branchIds,
            startDate: scope.start,
            endDate: scope.end,
          }
        : deserializeProfitFilters(
            sessionStorage.getItem(filtersStorageKey),
            branchIds,
          );
    if (!filters) return;
    setSelectedBranchIds(filters.branchIds);
    setStartDate(filters.startDate);
    setEndDate(filters.endDate);
    setActiveFilters(filters);
    sessionStorage.setItem(filtersStorageKey, serializeProfitFilters(filters));
  }, [loadingBranches, branches, searchParams, filtersStorageKey]);

  useEffect(() => {
    if (excluded.length === 0) return;
    const excludedIds = new Set(excluded.map((item) => item.branchId));
    setSelectedBranchIds((current) => {
      const filtered = current.filter((id) => !excludedIds.has(id));
      return filtered.length === current.length ? current : filtered;
    });
  }, [excluded]);

  const reportQuery = useBranchProfitReport(activeFilters);
  const reconciliationQuery = useChickenReconciliation(activeFilters);
  const report = reportQuery.data ?? null;
  const pendingQuery = usePendingCashReceipts(activeFilters?.branchIds ?? []);
  const pending = pendingQuery.data;
  const summary = useMemo(() => buildBranchProfitSummary(report), [report]);

  const showSpinner = (loadingBranches || reportQuery.isLoading) && !report;
  const showFullError = reportQuery.isError && !report;
  const displayedBranchIds = activeFilters?.branchIds ?? selectedBranchIds;
  const selectedBranchNames = displayedBranchIds
    .map((id) => branches.find((branch) => branch.id === id)?.name)
    .filter(Boolean) as string[];
  const selectedBranchLabel =
    selectedBranchNames.length === 0
      ? "Ninguna sucursal seleccionada todavía"
      : selectedBranchNames.length === 1
        ? selectedBranchNames[0]
        : `${selectedBranchNames.slice(0, 2).join(", ")}${
            selectedBranchNames.length > 2
              ? ` +${selectedBranchNames.length - 2}`
              : ""
          }`;
  const scopeLabel = activeFilters
    ? `Rango ${formatDateRange(activeFilters.startDate, activeFilters.endDate)}`
    : "Selecciona sucursales y periodo para generar el reporte";
  const branchesWithPending =
    pending?.branches.filter(
      (branch) => branch.pendingDayCount > 0 || branch.previousBalance !== 0,
    ).length ?? 0;
  const conciliacionLink =
    displayedBranchIds.length === 1
      ? `/business/${slug}/conciliacion?branch=${displayedBranchIds[0]}`
      : `/business/${slug}/conciliacion`;
  const scopeQuery = activeFilters
    ? buildProfitScopeParams(activeFilters).toString()
    : "";
  const profitReturnPath = `/business/${slug}/profit${scopeQuery ? `?${scopeQuery}` : ""}`;
  const linkWithScope = (path: string) => {
    const params = new URLSearchParams(scopeQuery);
    params.set("returnTo", profitReturnPath);
    return `/business/${slug}/${path}?${params.toString()}`;
  };

  const handleSearch = () => {
    if (selectedBranchIds.length === 0 || !startDate || !endDate) {
      setValidationError("Selecciona sucursales y un rango de fechas.");
      return;
    }

    const startOfDay = (d: Date) => {
      const x = new Date(d);
      x.setHours(0, 0, 0, 0);
      return x;
    };
    if (startOfDay(endDate) < startOfDay(startDate)) {
      setValidationError("La fecha final no puede ser menor a la inicial.");
      return;
    }

    setValidationError(null);
    const filters = {
      branchIds: selectedBranchIds,
      startDate,
      endDate,
    };
    setActiveFilters(filters);
    setSearchParams(buildProfitScopeParams(filters), { replace: true });
    sessionStorage.setItem(filtersStorageKey, serializeProfitFilters(filters));
  };

  const handleClearFilters = () => {
    setSelectedBranchIds([]);
    setStartDate(defaultRange.start);
    setEndDate(defaultRange.end);
    setActiveFilters(null);
    setValidationError(null);
    setSearchParams({}, { replace: true });
    sessionStorage.removeItem(filtersStorageKey);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <header className="flex flex-col gap-3 border-b border-slate-800 pb-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-white">
            Ganancias de sucursales
          </h1>
          <p className="text-sm text-slate-400">
            Ventas, costo de pollo, gastos y utilidad neta por periodo. La
            conciliación de efectivo se revisa en Conciliación de efectivo.
          </p>
          <ExcludedBranchesNote excluded={excluded} className="mt-2" />
        </div>
        <Link to={`/business/${slug}/profit/help`}>
          <Button color="light" size="sm">
            <HiQuestionMarkCircle className="mr-2 h-4 w-4" />
            Ayuda
          </Button>
        </Link>
      </header>

      <BranchProfitFilters
        branches={branches}
        selectedBranchIds={selectedBranchIds}
        onSelectedBranchIdsChange={setSelectedBranchIds}
        startDate={startDate}
        endDate={endDate}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
        onSearch={handleSearch}
        onClear={handleClearFilters}
      />

      {validationError && (
        <Alert
          color="failure"
          className="border border-red-900/40 bg-red-950/40"
        >
          {validationError}
        </Alert>
      )}

      {showSpinner ? (
        <div className="flex justify-center py-10">
          <Spinner size="lg" />
        </div>
      ) : showFullError ? (
        <Alert
          color="failure"
          className="border border-red-900/40 bg-red-950/40"
        >
          No se pudo cargar el reporte de ganancias.
        </Alert>
      ) : report ? (
        <>
          <BranchProfitChickenReconciliation
            slug={slug ?? "sucursales"}
            report={reconciliationQuery.data ?? null}
            scopeLabel={scopeLabel}
            isLoading={reconciliationQuery.isLoading}
            isError={reconciliationQuery.isError}
            onRetry={() => void reconciliationQuery.refetch()}
          />

          <BranchProfitSummary
            summary={summary}
            scopeLabel={scopeLabel}
            selectedBranchLabel={selectedBranchLabel}
          />

          <section className="flex flex-col gap-3 rounded-3xl border border-cyan-900/50 bg-cyan-950/20 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-[0.18em] text-cyan-300 uppercase">
                Conciliación pendiente
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold text-cyan-100">
                {formatMXN(pending?.totalPending ?? 0)}
              </p>
              <p className="text-sm text-cyan-200/80">
                {branchesWithPending} sucursales con días o diferencias
                pendientes
                {(pending?.totalMissingReportDays ?? 0) > 0
                  ? ` · ${pending?.totalMissingReportDays} días sin reporte`
                  : ""}
              </p>
            </div>
            <Button as={Link} to={conciliacionLink} color="light">
              Ver conciliación
            </Button>
          </section>

          <section className="rounded-3xl border border-slate-700/80 bg-slate-950/70 p-5">
            <div className="mb-4 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
              <div>
                <h3 className="text-base font-semibold text-white">
                  Rentabilidad por sucursal
                </h3>
                <p className="text-sm text-slate-400">
                  Utilidad de remesa menos gastos del periodo.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 text-sm">
                <Link
                  className="text-cyan-300 hover:text-cyan-200"
                  to={linkWithScope("expenses")}
                >
                  Ver gastos
                </Link>
                <Link
                  className="text-cyan-300 hover:text-cyan-200"
                  to={linkWithScope("salesAndBatches")}
                >
                  Ver remesas
                </Link>
              </div>
            </div>

            {summary.byBranch.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-700 px-4 py-8 text-center text-sm text-slate-400">
                No hay datos por sucursal para el filtro actual.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableHeadCell>Sucursal</TableHeadCell>
                      <TableHeadCell>Ventas</TableHeadCell>
                      <TableHeadCell>Costo pollo</TableHeadCell>
                      <TableHeadCell>Utilidad</TableHeadCell>
                      <TableHeadCell>Margen</TableHeadCell>
                      <TableHeadCell>Remesas</TableHeadCell>
                      <TableHeadCell>Piezas</TableHeadCell>
                    </TableRow>
                  </TableHead>
                  <TableBody className="divide-y divide-slate-800">
                    {summary.byBranch.map((branch) => (
                      <TableRow key={branch.label}>
                        <TableCell className="font-medium text-slate-100">
                          {branch.label}
                        </TableCell>
                        <TableCell className="font-mono">
                          {formatMXN(branch.totalSales)}
                        </TableCell>
                        <TableCell className="font-mono">
                          {formatMXN(branch.totalChickenCost)}
                        </TableCell>
                        <TableCell
                          className={`font-mono font-semibold ${
                            branch.totalProfit >= 0
                              ? "text-emerald-300"
                              : "text-rose-300"
                          }`}
                        >
                          {formatMXN(branch.totalProfit)}
                        </TableCell>
                        <TableCell className="text-slate-300">
                          {branch.totalSales > 0
                            ? `${((branch.totalProfit / branch.totalSales) * 100).toFixed(1)}%`
                            : "—"}
                        </TableCell>
                        <TableCell className="text-slate-300">
                          {branch.batchCount}
                        </TableCell>
                        <TableCell className="text-slate-300">
                          {formatNumber(branch.quantitySoldInRange)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </section>

          {reportQuery.isError && (
            <Alert
              color="warning"
              className="border border-amber-900/40 bg-amber-950/40 text-amber-100"
            >
              No se pudo refrescar el origen. Se muestran los datos ya cargados.
            </Alert>
          )}
        </>
      ) : (
        <BranchProfitEmptyState />
      )}
    </div>
  );
}
