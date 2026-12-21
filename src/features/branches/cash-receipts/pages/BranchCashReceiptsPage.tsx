import { Fragment, useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  Alert,
  Badge,
  Button,
  Datepicker,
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
  HiPlus,
  HiQuestionMarkCircle,
} from "react-icons/hi";
import BranchMultiSelect from "@/components/BranchMultiSelect";
import ExcludedBranchesNote from "@/components/ExcludedBranchesNote";
import { AccountingToast } from "@/features/accounting/components/AccountingToast";
import { useReportBranches } from "@/features/branches/branch/reportBranches.queries";
import {
  formatHumanDate,
  stringToDate,
  toLocalDateString,
} from "@/utils/date.utils";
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

type Tab = "pending" | "history" | "received";

const defaultHistoryFrom = () => {
  const date = new Date();
  date.setDate(date.getDate() - 30);
  return date;
};

const defaultExpectedRange = () => {
  const end = new Date();
  end.setHours(0, 0, 0, 0);
  end.setDate(end.getDate() - 1);
  const start = new Date(end);
  start.setDate(end.getDate() - 6);
  return { start, end };
};

const Stat = ({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: string;
  hint: string;
  tone?: "default" | "warning" | "danger";
}) => {
  const toneClass =
    tone === "danger"
      ? "border-rose-900/50 bg-rose-950/20 text-rose-200"
      : tone === "warning"
        ? "border-amber-900/50 bg-amber-950/20 text-amber-200"
        : "border-slate-700 bg-slate-900/60 text-slate-200";
  return (
    <div className={`rounded-2xl border p-4 ${toneClass}`}>
      <p className="text-[10px] font-semibold tracking-[0.18em] uppercase">
        {label}
      </p>
      <p className="mt-1 font-mono text-2xl font-semibold">{value}</p>
      <p className="mt-1 text-xs opacity-80">{hint}</p>
    </div>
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
            <TableHeadCell>Fecha</TableHeadCell>
            <TableHeadCell>Ventas</TableHeadCell>
            <TableHeadCell>Gastos</TableHeadCell>
            <TableHeadCell>Esperado</TableHeadCell>
            <TableHeadCell>Reporte POS</TableHeadCell>
            <TableHeadCell>Estado</TableHeadCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {visible.map((day) => (
            <TableRow key={day.date}>
              <TableCell className="font-medium text-slate-100">
                {formatHumanDate(day.date)}
              </TableCell>
              <TableCell>{formatMXN(day.sales)}</TableCell>
              <TableCell>{formatMXN(day.expenses)}</TableCell>
              <TableCell>
                {day.hasPosReport ? formatMXN(day.expected) : "—"}
              </TableCell>
              <TableCell>
                {day.hasPosReport ? (
                  <Badge color="success">Sí</Badge>
                ) : (
                  <Badge color="failure">No</Badge>
                )}
              </TableCell>
              <TableCell>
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
  const [selectedBranchIds, setSelectedBranchIds] = useState<number[]>([]);
  const [expandedBranchId, setExpandedBranchId] = useState<number | null>(null);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [registerBranchId, setRegisterBranchId] = useState<number | null>(null);
  const [registerStart, setRegisterStart] = useState<string | null>(null);
  const [registerEnd, setRegisterEnd] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [detailId, setDetailId] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [historyFrom, setHistoryFrom] = useState<Date | null>(
    defaultHistoryFrom,
  );
  const [historyTo, setHistoryTo] = useState<Date | null>(new Date());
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

  const historyQuery = useCashReceiptsList(
    {
      branchIds: effectiveBranchIds,
      from: historyFrom ? toLocalDateString(historyFrom) : "",
      to: historyTo ? toLocalDateString(historyTo) : "",
      status: historyStatus,
    },
    tab === "history",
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
      const parsed = branchIds
        .split(",")
        .map((value) => Number(value))
        .filter((value) => Number.isInteger(value) && value > 0);
      if (parsed.length > 0) {
        setSelectedBranchIds(parsed);
      }
    }
  }, [searchParams]);

  useEffect(() => {
    if (branchesLoading) return;
    const active = new Set(branches.map((branch) => branch.id));
    setSelectedBranchIds((current) => {
      const filtered = current.filter((id) => active.has(id));
      return filtered.length === current.length ? current : filtered;
    });
  }, [branches, branchesLoading]);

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

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-72">
          <BranchMultiSelect
            branches={branches}
            selected={selectedBranchIds}
            onChange={setSelectedBranchIds}
          />
        </div>
        <div className="flex gap-2">
          <Button
            color={tab === "pending" ? "blue" : "gray"}
            onClick={() => setTab("pending")}
          >
            Pendientes
          </Button>
          <Button
            color={tab === "history" ? "blue" : "gray"}
            onClick={() => setTab("history")}
          >
            Historial
          </Button>
          <Button
            color={tab === "received" ? "blue" : "gray"}
            onClick={() => setTab("received")}
          >
            Dinero recibido
          </Button>
        </div>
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
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <Stat
                  label="Total pendiente"
                  value={formatMXN(pending?.totalPending ?? 0)}
                  hint={`Saldo al ${pending?.asOf ? formatHumanDate(pending.asOf) : "ayer"}`}
                  tone={hasPending ? "warning" : "default"}
                />
                <Stat
                  label="Pendiente por días"
                  value={formatMXN(pending?.totalExpectedPending ?? 0)}
                  hint="Días sin recepción registrada"
                />
                <Stat
                  label="Saldo anterior"
                  value={formatMXN(pending?.totalPreviousBalance ?? 0)}
                  hint="Diferencias de recepciones anteriores"
                />
                <Stat
                  label="Días sin reporte"
                  value={String(pending?.totalMissingReportDays ?? 0)}
                  hint="Días sin POS; su monto puede estar incompleto"
                  tone={
                    (pending?.totalMissingReportDays ?? 0) > 0
                      ? "danger"
                      : "default"
                  }
                />
              </div>

              <ExpectedByUnitCard
                items={pending?.expectedByBusinessUnit ?? []}
                pendingItems={pending?.pendingExpectedByBusinessUnit ?? []}
                asOf={pending?.asOf ?? ""}
                branches={pendingBranches}
                expectedFrom={expectedFrom}
                expectedTo={expectedTo}
                onExpectedFromChange={handleExpectedFromChange}
                onExpectedToChange={handleExpectedToChange}
                isFetching={pendingQuery.isFetching}
              />

              <div className="overflow-hidden rounded-2xl border border-slate-800">
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableHeadCell>Sucursal</TableHeadCell>
                      <TableHeadCell>Forma habitual</TableHeadCell>
                      <TableHeadCell>Días pendientes</TableHeadCell>
                      <TableHeadCell>Pendiente por días</TableHeadCell>
                      <TableHeadCell>Saldo anterior</TableHeadCell>
                      <TableHeadCell>Total pendiente</TableHeadCell>
                      <TableHeadCell>Última recepción</TableHeadCell>
                      <TableHeadCell />
                    </TableRow>
                  </TableHead>
                  <TableBody className="divide-y divide-slate-800">
                    {pendingBranches.length === 0 && (
                      <TableRow>
                        <TableCell
                          colSpan={8}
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
                          <TableRow>
                            <TableCell className="font-medium text-slate-100">
                              <button
                                type="button"
                                className="flex items-center gap-2 text-left"
                                onClick={() =>
                                  setExpandedBranchId(
                                    expanded ? null : branch.branchId,
                                  )
                                }
                              >
                                {expanded ? (
                                  <HiChevronUp className="h-4 w-4 text-slate-400" />
                                ) : (
                                  <HiChevronDown className="h-4 w-4 text-slate-400" />
                                )}
                                {branch.branchName}
                              </button>
                            </TableCell>
                            <TableCell>
                              <ReceiptMethodBadge
                                method={branch.defaultReceiptMethod}
                              />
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
                            <TableCell className="font-mono">
                              {formatMXN(branch.expectedPending)}
                            </TableCell>
                            <TableCell className="font-mono">
                              {formatMXN(branch.previousBalance)}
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
                              {branch.lastReceivedDate
                                ? formatHumanDate(branch.lastReceivedDate)
                                : "Sin recepciones"}
                            </TableCell>
                            <TableCell>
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
                            <TableRow>
                              <TableCell colSpan={8} className="p-0">
                                <PendingDayRows days={branch.days} />
                              </TableCell>
                            </TableRow>
                          )}
                        </Fragment>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </>
      )}

      {tab === "history" && (
        <div className="space-y-4">
          <div className="grid gap-3 rounded-2xl border border-slate-800 p-4 md:grid-cols-4">
            <div>
              <Label>Desde</Label>
              <Datepicker
                language="es-MX"
                value={historyFrom ?? undefined}
                onChange={setHistoryFrom}
              />
            </div>
            <div>
              <Label>Hasta</Label>
              <Datepicker
                language="es-MX"
                value={historyTo ?? undefined}
                minDate={historyFrom ?? undefined}
                onChange={setHistoryTo}
              />
            </div>
            <div>
              <Label>Estado</Label>
              <Select
                value={historyStatus}
                onChange={(event) =>
                  setHistoryStatus(event.target.value as CashReceiptStatus | "")
                }
              >
                <option value="">Todos</option>
                <option value="CONFIRMED">Confirmadas</option>
                <option value="VOIDED">Anuladas</option>
              </Select>
            </div>
          </div>

          {historyQuery.isError && (
            <Alert color="failure">No se pudo cargar el historial.</Alert>
          )}

          {historyQuery.isLoading ? (
            <div className="flex justify-center py-12">
              <Spinner size="lg" />
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-slate-800">
              <Table>
                <TableHead>
                  <TableRow>
                    <TableHeadCell>Recibido</TableHeadCell>
                    <TableHeadCell>Sucursal</TableHeadCell>
                    <TableHeadCell>Periodo</TableHeadCell>
                    <TableHeadCell>Forma</TableHeadCell>
                    <TableHeadCell>Esperado</TableHeadCell>
                    <TableHeadCell>Recibido</TableHeadCell>
                    <TableHeadCell>Diferencia</TableHeadCell>
                    <TableHeadCell>Saldo</TableHeadCell>
                    <TableHeadCell>Estado</TableHeadCell>
                    <TableHeadCell />
                  </TableRow>
                </TableHead>
                <TableBody className="divide-y divide-slate-800">
                  {(historyQuery.data ?? []).length === 0 && (
                    <TableRow>
                      <TableCell
                        colSpan={10}
                        className="text-center text-slate-400"
                      >
                        No hay recepciones en el rango seleccionado.
                      </TableCell>
                    </TableRow>
                  )}
                  {(historyQuery.data ?? []).map((receipt: CashReceipt) => (
                    <TableRow key={receipt.id}>
                      <TableCell className="text-slate-200">
                        {formatHumanDate(receipt.receivedDate)}
                      </TableCell>
                      <TableCell className="font-medium text-slate-100">
                        {receipt.branchName}
                      </TableCell>
                      <TableCell className="text-slate-300">
                        {formatHumanDate(receipt.periodStart)} –{" "}
                        {formatHumanDate(receipt.periodEnd)}
                      </TableCell>
                      <TableCell>
                        <ReceiptMethodBadge method={receipt.receivedMethod} />
                      </TableCell>
                      <TableCell className="font-mono">
                        {formatMXN(receipt.expectedCash)}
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
                      <TableCell>
                        <Button
                          size="xs"
                          color="light"
                          onClick={() => setDetailId(receipt.id)}
                        >
                          Ver
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      )}

      {tab === "received" && (
        <ReceivedMoneyReportSection
          branchIds={effectiveBranchIds}
          branchesLoading={branchesLoading}
          dates={receivedDates}
          onDatesChange={setReceivedDates}
          excludeChicken={excludeChicken}
          onExcludeChickenChange={setExcludeChicken}
        />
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
