import { Fragment, useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  Alert,
  Badge,
  Button,
  Label,
  Select,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeadCell,
  TableRow,
} from "flowbite-react";
import {
  HiChevronDown,
  HiChevronUp,
  HiCog,
  HiFilter,
  HiPlus,
  HiQuestionMarkCircle,
} from "react-icons/hi";
import BranchMultiSelect from "@/components/BranchMultiSelect";
import DateRangeControls from "@/components/DateRangeControls";
import ExcludedBranchesNote from "@/components/ExcludedBranchesNote";
import { AccountingToast } from "@/features/accounting/components/AccountingToast";
import { useReportBranches } from "@/features/branches/branch/reportBranches.queries";
import {
  formatHumanDate,
  stringToDate,
  toLocalDateString,
} from "@/utils/date.utils";
import { REPORT_DATE_PRESETS } from "@/utils/dateRangePresets";
import { formatMXN } from "@/utils/moneyNumbers";
import {
  useCashReceiptSettings,
  useCashReceiptsList,
  usePendingCashReceipts,
} from "../api/cashReceipts.queries";
import type {
  CashReceipt,
  CashReceiptStatus,
  PendingBranch,
  PendingCashReceipts,
  PendingDay,
} from "../types";
import {
  formatSignedMXN,
  receiptBalanceStatusLabel,
  balanceStatus,
} from "../utils/cashReceiptMath";
import CashReceiptDetailModal from "../components/CashReceiptDetailModal";
import CashReceiptSettingsModal from "../components/CashReceiptSettingsModal";
import RegisterCashReceiptModal from "../components/RegisterCashReceiptModal";
import ExpectedByUnitCard from "../components/ExpectedByUnitCard";
import ReceivedMoneyReportSection from "../components/ReceivedMoneyReportSection";
import { defaultReceivedMoneyRange } from "../utils/receivedMoneyReport";
import {
  PendingDayBadge,
  ReceiptMethodBadge,
  ReceiptStatusBadge,
} from "../components/CashReceiptBadges";

type Tab = "pending" | "receipts";
type PendingView = "branches" | "expected";
type ReceiptsView = "summary" | "detail";

const pageHeadCellClass = "bg-slate-900/90 px-4 py-3 text-slate-300";
const pageCellClass = "px-4";

const defaultExpectedRange = () => {
  const end = new Date();
  end.setHours(0, 0, 0, 0);
  end.setDate(end.getDate() - 1);
  const start = new Date(end);
  start.setDate(end.getDate() - 6);
  return { start, end };
};

const pendingStatusExplanation = (
  status: ReturnType<typeof balanceStatus>,
): string => {
  if (status === "FALTANTE") {
    return "Falta dinero por recibir. Revisa los días sin recepción y las diferencias de recepciones anteriores.";
  }
  if (status === "SOBRANTE") {
    return "Se recibió más dinero del esperado. La diferencia queda como saldo para la siguiente recepción.";
  }
  return "No hay diferencia pendiente para esta sucursal.";
};

const PendingSummary = ({
  pending,
  hasPending,
}: {
  pending: PendingCashReceipts | undefined;
  hasPending: boolean;
}) => {
  const missingDays = pending?.totalMissingReportDays ?? 0;
  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
      <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.16em] text-slate-400 uppercase">
            Total pendiente
          </p>
          <p
            className={`mt-1 font-mono text-xl font-semibold ${
              hasPending ? "text-amber-200" : "text-white"
            }`}
          >
            {formatMXN(pending?.totalPending ?? 0)}
          </p>
          <p className="text-[11px] text-slate-400">
            Saldo al {pending?.asOf ? formatHumanDate(pending.asOf) : "ayer"}
          </p>
        </div>
        <div className="hidden h-12 w-px bg-slate-800 sm:block" />
        <div>
          <p className="text-[10px] font-semibold tracking-[0.16em] text-slate-400 uppercase">
            Pendiente por días
          </p>
          <p className="mt-1 font-mono text-base font-semibold text-slate-100">
            {formatMXN(pending?.totalExpectedPending ?? 0)}
          </p>
          <p className="text-[11px] text-slate-400">
            Días sin recepción registrada
          </p>
        </div>
        <div>
          <p className="text-[10px] font-semibold tracking-[0.16em] text-slate-400 uppercase">
            Saldo anterior
          </p>
          <p className="mt-1 font-mono text-base font-semibold text-slate-100">
            {formatMXN(pending?.totalPreviousBalance ?? 0)}
          </p>
          <p className="text-[11px] text-slate-400">
            Diferencias de recepciones anteriores
          </p>
        </div>
        <div>
          <p className="text-[10px] font-semibold tracking-[0.16em] text-slate-400 uppercase">
            Días sin reporte
          </p>
          <p
            className={`mt-1 font-mono text-base font-semibold ${
              missingDays > 0 ? "text-rose-200" : "text-slate-100"
            }`}
          >
            {missingDays}
          </p>
          <p className="text-[11px] text-slate-400">
            Días sin POS; su monto puede estar incompleto
          </p>
        </div>
      </div>
      <p className="mt-3 text-[11px] text-slate-400">
        Total pendiente = pendiente por días + saldo anterior.
      </p>
    </section>
  );
};

const PendingDayRows = ({ days }: { days: PendingDay[] }) => {
  const visible = days.filter((day) => day.status !== "COVERED");
  if (visible.length === 0) {
    return (
      <p className="px-4 py-4 text-sm text-slate-400">
        Todos los días del rango ya tienen recepción registrada.
      </p>
    );
  }
  return (
    <div className="overflow-x-auto border-t border-slate-800 bg-slate-950/50">
      <Table>
        <TableHead>
          <TableRow>
            <TableHeadCell className={pageHeadCellClass}>Fecha</TableHeadCell>
            <TableHeadCell className={pageHeadCellClass}>Ventas</TableHeadCell>
            <TableHeadCell className={pageHeadCellClass}>Gastos</TableHeadCell>
            <TableHeadCell className={pageHeadCellClass}>
              Esperado
            </TableHeadCell>
            <TableHeadCell className={pageHeadCellClass}>
              Reporte POS
            </TableHeadCell>
            <TableHeadCell className={pageHeadCellClass}>Estado</TableHeadCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {visible.map((day) => (
            <TableRow key={day.date}>
              <TableCell
                className={`${pageCellClass} font-medium text-slate-100`}
              >
                {formatHumanDate(day.date)}
              </TableCell>
              <TableCell className={`${pageCellClass} text-slate-300`}>
                {formatMXN(day.sales)}
              </TableCell>
              <TableCell className={`${pageCellClass} text-slate-300`}>
                {formatMXN(day.expenses)}
              </TableCell>
              <TableCell className={`${pageCellClass} text-slate-300`}>
                {day.hasPosReport ? formatMXN(day.expected) : "—"}
              </TableCell>
              <TableCell className={pageCellClass}>
                {day.hasPosReport ? (
                  <Badge color="success">Sí</Badge>
                ) : (
                  <Badge color="failure">No</Badge>
                )}
              </TableCell>
              <TableCell className={pageCellClass}>
                <PendingDayBadge status={day.status} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

export default function BranchCashReceiptsPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const {
    branches,
    excluded,
    isLoading: branchesLoading,
  } = useReportBranches();
  const settingsQuery = useCashReceiptSettings();
  const settings = settingsQuery.data ?? [];

  const [tab, setTab] = useState<Tab>("pending");
  const [pendingView, setPendingView] = useState<PendingView>("branches");
  const [receiptsView, setReceiptsView] = useState<ReceiptsView>("summary");
  const [selectedBranchIds, setSelectedBranchIds] = useState<number[]>([]);
  const [expandedBranchId, setExpandedBranchId] = useState<number | null>(null);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [registerBranchId, setRegisterBranchId] = useState<number | null>(null);
  const [registerStart, setRegisterStart] = useState<string | null>(null);
  const [registerEnd, setRegisterEnd] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [detailId, setDetailId] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [historyStatus, setHistoryStatus] = useState<CashReceiptStatus | "">(
    "",
  );
  const [initialExpectedRange] = useState(defaultExpectedRange);
  const [expectedFrom, setExpectedFrom] = useState<Date | null>(
    initialExpectedRange.start,
  );
  const [expectedTo, setExpectedTo] = useState<Date | null>(
    initialExpectedRange.end,
  );
  const [expectedRangeTouched, setExpectedRangeTouched] = useState(false);
  const [receivedDates, setReceivedDates] = useState(() =>
    defaultReceivedMoneyRange(),
  );
  const [excludeChicken, setExcludeChicken] = useState(false);

  const effectiveBranchIds = useMemo(
    () =>
      selectedBranchIds.length > 0
        ? selectedBranchIds
        : branches.map((branch) => branch.id),
    [selectedBranchIds, branches],
  );

  const pendingQuery = usePendingCashReceipts(
    effectiveBranchIds,
    undefined,
    expectedFrom ? toLocalDateString(expectedFrom) : undefined,
    expectedTo ? toLocalDateString(expectedTo) : undefined,
  );
  const pending = pendingQuery.data;

  useEffect(() => {
    if (expectedRangeTouched || !pending?.asOf) return;
    const end = stringToDate(pending.asOf);
    const start = new Date(end);
    start.setDate(end.getDate() - 6);
    setExpectedFrom(start);
    setExpectedTo(end);
  }, [pending?.asOf, expectedRangeTouched]);

  const receivedFrom = toLocalDateString(receivedDates.start);
  const receivedTo = toLocalDateString(receivedDates.end);

  const historyQuery = useCashReceiptsList(
    {
      branchIds: effectiveBranchIds,
      from: receivedFrom,
      to: receivedTo,
      status: historyStatus,
    },
    tab === "receipts" && receiptsView === "detail",
  );

  useEffect(() => {
    const receiptId = searchParams.get("receipt");
    if (receiptId && Number(receiptId) > 0) {
      setDetailId(Number(receiptId));
    }
    const branchId = searchParams.get("branch");
    if (branchId && Number(branchId) > 0) {
      setSelectedBranchIds([Number(branchId)]);
    }
    const branchIds = searchParams.get("branches");
    if (branchIds) {
      const parsed = Array.from(
        new Set(
          branchIds
            .split(",")
            .map((value) => Number(value))
            .filter((value) => Number.isInteger(value) && value > 0),
        ),
      );
      if (parsed.length > 0) {
        setSelectedBranchIds(parsed);
      }
    }
  }, [searchParams]);

  useEffect(() => {
    if (branchesLoading) return;
    const active = new Set(branches.map((branch) => branch.id));
    setSelectedBranchIds((current) => {
      const filtered = Array.from(
        new Set(current.filter((id) => active.has(id))),
      );
      return filtered.length === current.length ? current : filtered;
    });
  }, [branches, branchesLoading, selectedBranchIds]);

  const openRegister = (branch?: PendingBranch) => {
    setRegisterBranchId(branch?.branchId ?? selectedBranchIds[0] ?? null);
    setRegisterStart(branch?.pendingStart ?? null);
    setRegisterEnd(branch?.pendingEnd ?? null);
    setRegisterOpen(true);
  };

  const activeBranchIds = useMemo(
    () => new Set(branches.map((branch) => branch.id)),
    [branches],
  );
  const pendingBranches = useMemo(
    () =>
      (pending?.branches ?? []).filter((branch) =>
        activeBranchIds.has(branch.branchId),
      ),
    [pending?.branches, activeBranchIds],
  );
  const hasPending = pendingBranches.some(
    (branch) => branch.pendingDayCount > 0 || branch.previousBalance !== 0,
  );

  const handleExpectedFromChange = (date: Date | null) => {
    setExpectedRangeTouched(true);
    setExpectedFrom(date);
  };
  const handleExpectedToChange = (date: Date | null) => {
    setExpectedRangeTouched(true);
    setExpectedTo(date);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <AccountingToast message={toast} onDismiss={() => setToast(null)} />

      <header className="flex flex-col gap-3 border-b border-slate-800 pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-white">
            Conciliación de efectivo
          </h1>
          <p className="text-sm text-slate-400">
            Registra el dinero que cada sucursal envía a la oficina, en efectivo
            o por depósito, y revisa los días que aún no tienen recepción.
          </p>
          <ExcludedBranchesNote
            excluded={excluded}
            label="de la conciliación"
            className="mt-2"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button color="light" size="sm" onClick={() => setSettingsOpen(true)}>
            <HiCog className="mr-2 h-4 w-4" />
            Configurar
          </Button>
          <Button
            as={Link}
            to={`/business/${slug}/conciliacion/help`}
            color="light"
            size="sm"
          >
            <HiQuestionMarkCircle className="mr-2 h-4 w-4" />
            Ayuda
          </Button>
          <Button size="sm" onClick={() => openRegister()}>
            <HiPlus className="mr-2 h-4 w-4" />
            Registrar recepción
          </Button>
        </div>
      </header>

      <section
        className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4"
        aria-label="Filtro de sucursales"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-slate-300 uppercase">
            <HiFilter className="h-4 w-4 text-cyan-300" aria-hidden />
            Filtro de sucursales
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {selectedBranchIds.length > 0 && (
              <Button
                size="xs"
                color="gray"
                onClick={() => setSelectedBranchIds([])}
              >
                Limpiar selección
              </Button>
            )}
            <p className="text-xs text-slate-400">
              Aplica a Pendientes, Esperado por unidad y Recepciones.
            </p>
          </div>
        </div>
        <div className="max-w-xl">
          <BranchMultiSelect
            branches={branches}
            selected={selectedBranchIds}
            onChange={setSelectedBranchIds}
          />
        </div>
      </section>

      <div className="flex flex-wrap gap-2">
        <Button
          color={tab === "pending" ? "blue" : "gray"}
          onClick={() => setTab("pending")}
        >
          Pendientes
        </Button>
        <Button
          color={tab === "receipts" ? "blue" : "gray"}
          onClick={() => setTab("receipts")}
        >
          Recepciones
        </Button>
      </div>

      {tab === "pending" && pendingQuery.isError && (
        <Alert color="failure">
          No se pudo cargar el dinero pendiente de las sucursales.
        </Alert>
      )}

      {tab === "pending" && (
        <>
          {pendingQuery.isLoading ? (
            <div className="flex justify-center py-12">
              <Spinner size="lg" />
            </div>
          ) : (
            <>
              <PendingSummary pending={pending} hasPending={hasPending} />

              <div
                className="flex flex-wrap gap-2"
                role="group"
                aria-label="Vista de pendientes"
              >
                <Button
                  size="sm"
                  color={pendingView === "branches" ? "blue" : "gray"}
                  aria-pressed={pendingView === "branches"}
                  onClick={() => setPendingView("branches")}
                >
                  Por sucursal
                </Button>
                <Button
                  size="sm"
                  color={pendingView === "expected" ? "blue" : "gray"}
                  aria-pressed={pendingView === "expected"}
                  onClick={() => setPendingView("expected")}
                >
                  Esperado por unidad
                </Button>
              </div>

              {pendingView === "expected" && (
                <ExpectedByUnitCard
                  items={pending?.expectedByBusinessUnit ?? []}
                  pendingItems={pending?.pendingExpectedByBusinessUnit ?? []}
                  asOf={pending?.asOf ?? ""}
                  branches={pendingBranches}
                  branchOptions={branches}
                  selectedBranchIds={selectedBranchIds}
                  onBranchSelectionChange={setSelectedBranchIds}
                  expectedFrom={expectedFrom}
                  expectedTo={expectedTo}
                  onExpectedFromChange={handleExpectedFromChange}
                  onExpectedToChange={handleExpectedToChange}
                  isFetching={pendingQuery.isFetching}
                />
              )}

              {pendingView === "branches" && (
                <div className="overflow-x-auto rounded-2xl border border-slate-800">
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableHeadCell className={pageHeadCellClass}>
                          Sucursal
                        </TableHeadCell>
                        <TableHeadCell className={pageHeadCellClass}>
                          Días pendientes
                        </TableHeadCell>
                        <TableHeadCell className={pageHeadCellClass}>
                          Total pendiente
                        </TableHeadCell>
                        <TableHeadCell className={pageHeadCellClass}>
                          Última recepción
                        </TableHeadCell>
                        <TableHeadCell className={pageHeadCellClass} />
                      </TableRow>
                    </TableHead>
                    <TableBody className="divide-y divide-slate-800">
                      {pendingBranches.length === 0 && (
                        <TableRow>
                          <TableCell
                            colSpan={5}
                            className="text-center text-slate-400"
                          >
                            No hay sucursales para mostrar.
                          </TableCell>
                        </TableRow>
                      )}
                      {pendingBranches.map((branch) => {
                        const expanded = expandedBranchId === branch.branchId;
                        const status = balanceStatus(branch.totalPending);
                        return (
                          <Fragment key={branch.branchId}>
                            <TableRow
                              className={`cursor-pointer transition-colors hover:bg-slate-900/40 ${
                                expanded ? "bg-slate-900/30" : ""
                              }`}
                              onClick={(event) => {
                                if (
                                  (event.target as HTMLElement).closest(
                                    "button,a",
                                  )
                                ) {
                                  return;
                                }
                                setExpandedBranchId(
                                  expanded ? null : branch.branchId,
                                );
                              }}
                            >
                              <TableCell className="font-medium text-slate-100">
                                <button
                                  type="button"
                                  className="flex items-center gap-2 text-left font-medium text-slate-100 hover:text-white focus:ring-1 focus:ring-cyan-400 focus:outline-none"
                                  aria-expanded={expanded}
                                  aria-label={`${expanded ? "Ocultar" : "Ver"} detalle pendiente de ${branch.branchName}`}
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    setExpandedBranchId(
                                      expanded ? null : branch.branchId,
                                    );
                                  }}
                                >
                                  {expanded ? (
                                    <HiChevronUp
                                      className="h-4 w-4 text-slate-400"
                                      aria-hidden
                                    />
                                  ) : (
                                    <HiChevronDown
                                      className="h-4 w-4 text-slate-400"
                                      aria-hidden
                                    />
                                  )}
                                  {branch.branchName}
                                </button>
                              </TableCell>
                              <TableCell>
                                <span className="font-semibold text-slate-100">
                                  {branch.pendingDayCount}
                                </span>
                                {branch.missingReportDays > 0 && (
                                  <span className="ml-2 text-xs text-rose-300">
                                    {branch.missingReportDays} sin reporte
                                  </span>
                                )}
                              </TableCell>
                              <TableCell
                                className={`font-mono font-semibold ${
                                  status === "CUADRA"
                                    ? "text-emerald-300"
                                    : status === "FALTANTE"
                                      ? "text-rose-300"
                                      : "text-amber-300"
                                }`}
                              >
                                {formatMXN(branch.totalPending)}
                                <span className="ml-1 text-[10px] uppercase">
                                  {receiptBalanceStatusLabel(status)}
                                </span>
                              </TableCell>
                              <TableCell className="text-slate-300">
                                {branch.lastReceivedDate ? (
                                  branch.lastReceiptId ? (
                                    <button
                                      type="button"
                                      className="text-left underline-offset-2 hover:text-white hover:underline focus:ring-1 focus:ring-cyan-400 focus:outline-none"
                                      aria-label={`Ver última recepción de ${branch.branchName} del ${formatHumanDate(branch.lastReceivedDate)}`}
                                      onClick={(event) => {
                                        event.stopPropagation();
                                        setDetailId(branch.lastReceiptId!);
                                      }}
                                    >
                                      {formatHumanDate(branch.lastReceivedDate)}
                                    </button>
                                  ) : (
                                    formatHumanDate(branch.lastReceivedDate)
                                  )
                                ) : (
                                  "Sin recepciones"
                                )}
                              </TableCell>
                              <TableCell className="text-right">
                                <Button
                                  size="xs"
                                  onClick={() => openRegister(branch)}
                                  disabled={
                                    branch.pendingDayCount === 0 &&
                                    branch.previousBalance === 0
                                  }
                                >
                                  Registrar
                                </Button>
                              </TableCell>
                            </TableRow>
                            {expanded && (
                              <TableRow className="bg-slate-900/30 hover:bg-transparent">
                                <TableCell colSpan={5} className="p-0">
                                  <div className="space-y-3 border-t border-slate-800 bg-slate-950/50 p-4">
                                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-300">
                                      <span className="inline-flex items-center gap-1.5">
                                        <span className="text-slate-400">
                                          Forma habitual:
                                        </span>
                                        <ReceiptMethodBadge
                                          method={branch.defaultReceiptMethod}
                                        />
                                      </span>
                                      <span>
                                        <span className="text-slate-400">
                                          Pendiente por días:
                                        </span>{" "}
                                        <strong className="font-mono text-slate-100">
                                          {formatMXN(branch.expectedPending)}
                                        </strong>
                                      </span>
                                      <span>
                                        <span className="text-slate-400">
                                          Saldo anterior:
                                        </span>{" "}
                                        <strong className="font-mono text-slate-100">
                                          {formatMXN(branch.previousBalance)}
                                        </strong>
                                      </span>
                                    </div>
                                    <p className="text-xs text-slate-300">
                                      {pendingStatusExplanation(status)}
                                    </p>
                                    <PendingDayRows days={branch.days} />
                                  </div>
                                </TableCell>
                              </TableRow>
                            )}
                          </Fragment>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </>
          )}
        </>
      )}

      {tab === "receipts" && (
        <div className="space-y-4">
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Vista de recepciones"
          >
            <Button
              size="sm"
              color={receiptsView === "summary" ? "blue" : "gray"}
              aria-pressed={receiptsView === "summary"}
              onClick={() => setReceiptsView("summary")}
            >
              Por sucursal
            </Button>
            <Button
              size="sm"
              color={receiptsView === "detail" ? "blue" : "gray"}
              aria-pressed={receiptsView === "detail"}
              onClick={() => setReceiptsView("detail")}
            >
              Una por una
            </Button>
          </div>

          {receiptsView === "summary" && (
            <ReceivedMoneyReportSection
              branchIds={effectiveBranchIds}
              branchesLoading={branchesLoading}
              dates={receivedDates}
              onDatesChange={setReceivedDates}
              excludeChicken={excludeChicken}
              onExcludeChickenChange={setExcludeChicken}
              onOpenReceipt={setDetailId}
            />
          )}

          {receiptsView === "detail" && (
            <div className="space-y-4">
              <section className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
                  <div className="min-w-0 flex-1">
                    <span className="mb-1 flex items-center gap-1 text-xs font-medium text-slate-400">
                      Fecha de recepción
                    </span>
                    <DateRangeControls
                      value={receivedDates}
                      onChange={setReceivedDates}
                      pinnedPresets={REPORT_DATE_PRESETS}
                    />
                  </div>
                  <div className="min-w-40">
                    <Label
                      htmlFor="receipt-status-filter"
                      className="mb-1 block text-xs font-medium text-slate-400"
                    >
                      Estado
                    </Label>
                    <Select
                      id="receipt-status-filter"
                      value={historyStatus}
                      onChange={(event) =>
                        setHistoryStatus(
                          event.target.value as CashReceiptStatus | "",
                        )
                      }
                    >
                      <option value="">Todas</option>
                      <option value="CONFIRMED">Confirmadas</option>
                      <option value="VOIDED">Anuladas</option>
                    </Select>
                  </div>
                </div>
              </section>

              {historyQuery.isError && (
                <Alert color="failure">
                  No se pudieron cargar las recepciones.
                </Alert>
              )}

              {historyQuery.isLoading ? (
                <div className="flex justify-center py-12">
                  <Spinner size="lg" />
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-slate-800">
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableHeadCell className={pageHeadCellClass}>
                          Recibido el
                        </TableHeadCell>
                        <TableHeadCell className={pageHeadCellClass}>
                          Sucursal
                        </TableHeadCell>
                        <TableHeadCell className={pageHeadCellClass}>
                          Periodo
                        </TableHeadCell>
                        <TableHeadCell className={pageHeadCellClass}>
                          Forma
                        </TableHeadCell>
                        <TableHeadCell className={pageHeadCellClass}>
                          Total recibido
                        </TableHeadCell>
                        <TableHeadCell className={pageHeadCellClass}>
                          Diferencia
                        </TableHeadCell>
                        <TableHeadCell className={pageHeadCellClass}>
                          Saldo
                        </TableHeadCell>
                        <TableHeadCell className={pageHeadCellClass}>
                          Estado
                        </TableHeadCell>
                      </TableRow>
                    </TableHead>
                    <TableBody className="divide-y divide-slate-800">
                      {(historyQuery.data ?? []).length === 0 && (
                        <TableRow>
                          <TableCell
                            colSpan={8}
                            className="text-center text-slate-400"
                          >
                            No hay recepciones en el rango seleccionado.
                          </TableCell>
                        </TableRow>
                      )}
                      {(historyQuery.data ?? []).map((receipt: CashReceipt) => (
                        <TableRow
                          key={receipt.id}
                          className="cursor-pointer transition-colors hover:bg-slate-900/40"
                          onClick={() => setDetailId(receipt.id)}
                        >
                          <TableCell className="text-slate-200">
                            <button
                              type="button"
                              className="text-left underline-offset-2 hover:text-white hover:underline focus:ring-1 focus:ring-cyan-400 focus:outline-none"
                              aria-label={`Ver detalle de la recepción de ${receipt.branchName} del ${formatHumanDate(receipt.receivedDate)}`}
                              onClick={(event) => {
                                event.stopPropagation();
                                setDetailId(receipt.id);
                              }}
                            >
                              {formatHumanDate(receipt.receivedDate)}
                            </button>
                          </TableCell>
                          <TableCell className="font-medium text-slate-100">
                            {receipt.branchName}
                          </TableCell>
                          <TableCell className="text-slate-300">
                            {formatHumanDate(receipt.periodStart)} –{" "}
                            {formatHumanDate(receipt.periodEnd)}
                          </TableCell>
                          <TableCell>
                            <ReceiptMethodBadge
                              method={receipt.receivedMethod}
                            />
                          </TableCell>
                          <TableCell className="font-mono">
                            {formatMXN(receipt.receivedCash)}
                          </TableCell>
                          <TableCell className="font-mono">
                            {formatSignedMXN(receipt.difference)}
                          </TableCell>
                          <TableCell className="font-mono">
                            {formatMXN(receipt.balanceAfter)}
                          </TableCell>
                          <TableCell>
                            <ReceiptStatusBadge status={receipt.status} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <RegisterCashReceiptModal
        open={registerOpen}
        onClose={() => setRegisterOpen(false)}
        branches={branches}
        settings={settings}
        initialBranchId={registerBranchId}
        initialPeriodStart={registerStart}
        initialPeriodEnd={registerEnd}
        onSaved={() => {
          setToast("Recepción registrada.");
          void pendingQuery.refetch();
          void historyQuery.refetch();
        }}
      />

      <CashReceiptDetailModal
        open={detailId != null}
        receiptId={detailId}
        onClose={() => setDetailId(null)}
        onVoided={() => {
          setToast("Recepción anulada.");
          void pendingQuery.refetch();
          void historyQuery.refetch();
        }}
      />

      <CashReceiptSettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        branches={branches}
        settings={settings}
        isLoading={settingsQuery.isLoading}
        onSaved={() => {
          setToast("Configuración actualizada.");
          void settingsQuery.refetch();
          void pendingQuery.refetch();
        }}
      />
    </div>
  );
}
