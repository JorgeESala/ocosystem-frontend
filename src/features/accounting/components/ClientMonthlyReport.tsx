import { Badge, Button, Spinner } from "flowbite-react";
import { useMemo, useState } from "react";
import { formatMXN } from "@/utils/moneyNumbers";
import {
  formatDateToISO,
  formatHumanDate,
  getLastDays,
} from "@/utils/date.utils";
import DateRangePicker from "@/components/DateRangePicker";
import { useClientStatementSummary } from "../api/client-summary.queries";
import {
  useCancelPayment,
  usePaymentApplications,
} from "../api/payments.queries";
import type { ClientMonthlyReportPdfInput } from "../api/client-summary.api";
import { summarizeCancelImpact } from "../utils/unappliedCredit";
import { InfoTip } from "@/components/InfoTip";
import {
  CargosHelpContent,
  PagosHelpContent,
  SaldoFinalHelpContent,
  SaldoInicialHelpContent,
} from "./AccountingHelpContent";
import { AccountingErrorAlert } from "./AccountingErrorAlert";
import { statementRowLabel } from "../utils/openAccounts";
import {
  buildStatementMovementTotals,
  formatStatementMovementEffect,
} from "../utils/clientStatementMovements";

interface Props {
  debtorEntityId: number;
  debtorName: string;
  debtorLabel?: string;
  from: string;
  to: string;
  onRangeChange: (from: string, to: string) => void;
  creditorNames: Map<number, string>;
  onExportPdf?: (input: ClientMonthlyReportPdfInput) => void;
  onSuccessToast?: (message: string) => void;
}

const METHOD_LABELS: Record<string, string> = {
  CASH: "Efectivo",
  BANK_TRANSFER: "Transferencia",
  DEPOSIT: "Depósito",
  CHECK: "Cheque",
  SPEI: "SPEI",
  OTHER: "Otro",
};

const toDate = (iso: string): Date | null => {
  const date = new Date(`${iso}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
};

const monthBounds = (offset: number): { from: string; to: string } => {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const last = new Date(now.getFullYear(), now.getMonth() + offset + 1, 0);
  return { from: formatDateToISO(first), to: formatDateToISO(last) };
};

export const ClientMonthlyReport = ({
  debtorEntityId,
  debtorName,
  debtorLabel = "cliente",
  from,
  to,
  onRangeChange,
  creditorNames,
  onExportPdf,
  onSuccessToast,
}: Props) => {
  const unappliedBalanceOwner =
    debtorLabel === "sucursal" ? "de la sucursal" : "del cliente";
  const start = useMemo(() => toDate(from), [from]);
  const end = useMemo(() => toDate(to), [to]);
  const validRange = start != null && end != null && start <= end;
  const cancelPayment = useCancelPayment();
  const [confirmingPaymentId, setConfirmingPaymentId] = useState<number | null>(
    null,
  );

  const { data, isLoading, isError, error, refetch } =
    useClientStatementSummary({
      debtorEntityId,
      from,
      to,
      enabled: validRange,
    });

  const unappliedPayments = useMemo(
    () =>
      (data?.payments ?? []).filter(
        (payment) => payment.status === "ACTIVE" && payment.remainingAmount > 0,
      ),
    [data?.payments],
  );
  const unappliedTotal = useMemo(
    () =>
      unappliedPayments.reduce(
        (sum, payment) => sum + payment.remainingAmount,
        0,
      ),
    [unappliedPayments],
  );
  const movementRows = useMemo(
    () =>
      buildStatementMovementTotals(
        data?.movements ?? [],
        data?.openingBalance ?? 0,
      ),
    [data?.movements, data?.openingBalance],
  );

  const handlePickerChange = (nextStart: Date | null, nextEnd: Date | null) => {
    if (nextStart && nextEnd) {
      onRangeChange(formatDateToISO(nextStart), formatDateToISO(nextEnd));
    }
  };

  const applyPreset = (offset: number) => {
    const bounds = monthBounds(offset);
    onRangeChange(bounds.from, bounds.to);
  };

  const applyRecent = () => {
    const range = getLastDays(30);
    onRangeChange(formatDateToISO(range.start), formatDateToISO(range.end));
  };

  const handleCancel = (paymentId: number, folio?: string | null) => {
    cancelPayment.mutate(paymentId, {
      onSuccess: () => {
        onSuccessToast?.(`Pago cancelado · folio ${folio ?? "sin folio"}`);
        setConfirmingPaymentId(null);
      },
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="space-y-2">
          <DateRangePicker
            key={`${from}-${to}`}
            startDate={start}
            endDate={end}
            onChange={handlePickerChange}
          />
          <div className="flex flex-wrap gap-2">
            <Button size="xs" color="gray" onClick={applyRecent}>
              Últimos 30 días
            </Button>
            <Button size="xs" color="gray" onClick={() => applyPreset(0)}>
              Este mes
            </Button>
            <Button size="xs" color="gray" onClick={() => applyPreset(-1)}>
              Mes pasado
            </Button>
          </div>
          {start && end && (
            <p className="text-xs text-gray-400">
              Del {formatHumanDate(from, "short")} al{" "}
              {formatHumanDate(to, "short")}
            </p>
          )}
        </div>
        {data && onExportPdf && (
          <Button
            size="xs"
            color="gray"
            onClick={() =>
              onExportPdf({
                debtorName,
                debtorLabel,
                from: data.from,
                to: data.to,
                openingBalance: data.openingBalance,
                totalCharges: data.totalCharges,
                totalPayments: data.totalPayments,
                closingBalance: data.closingBalance,
                movements: movementRows.map(({ movement: m }) => ({
                  movementDate: m.movementDate,
                  creditorName:
                    creditorNames.get(m.creditorEntityId) ??
                    `Entidad ${m.creditorEntityId}`,
                  movementType: m.movementType,
                  amount: m.amount,
                  balanceAfter: m.balanceAfter,
                  folio: m.folio,
                  note: m.note,
                })),
                payments: unappliedPayments.map((payment) => ({
                  paymentDate: payment.paymentDate,
                  creditorName:
                    payment.receiverEntityId != null
                      ? (creditorNames.get(payment.receiverEntityId) ??
                        `Entidad ${payment.receiverEntityId}`)
                      : "—",
                  paymentMethod:
                    METHOD_LABELS[payment.paymentMethod] ??
                    payment.paymentMethod,
                  amount: payment.amount,
                  appliedAmount: payment.appliedAmount,
                  remainingAmount: payment.remainingAmount,
                  folio: payment.folio,
                  status: payment.status,
                })),
              })
            }
          >
            Exportar PDF
          </Button>
        )}
      </div>

      {!validRange ? (
        <p className="text-sm text-yellow-300">
          Elige una fecha de inicio anterior o igual a la fecha de fin.
        </p>
      ) : isLoading ? (
        <div className="flex justify-center py-6">
          <Spinner />
        </div>
      ) : isError ? (
        <AccountingErrorAlert error={error} onRetry={() => refetch()} />
      ) : !data ? null : (
        <>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg border border-gray-700 bg-gray-900/50 p-3">
              <p className="flex items-center gap-1 text-[10px] tracking-wider text-gray-400 uppercase">
                Saldo inicial
                <InfoTip title="Saldo inicial" align="left">
                  <SaldoInicialHelpContent debtorLabel={debtorLabel} />
                </InfoTip>
              </p>
              <p className="text-lg font-bold text-white">
                {formatMXN(data.openingBalance)}
              </p>
            </div>
            <div className="rounded-lg border border-gray-700 bg-gray-900/50 p-3">
              <p className="flex items-center gap-1 text-[10px] tracking-wider text-gray-400 uppercase">
                Saldo final
                <InfoTip title="Saldo final" align="right">
                  <SaldoFinalHelpContent debtorLabel={debtorLabel} />
                </InfoTip>
              </p>
              <p className="text-lg font-bold text-white">
                {formatMXN(data.closingBalance)}
              </p>
            </div>
            <div className="rounded-lg border border-red-900/40 bg-red-950/20 p-3">
              <p className="flex items-center gap-1 text-[10px] tracking-wider text-red-300 uppercase">
                Cargos
                <InfoTip title="Cargos" align="left">
                  <CargosHelpContent />
                </InfoTip>
              </p>
              <p className="text-lg font-bold text-white">
                {formatMXN(data.totalCharges)}
              </p>
            </div>
            <div className="rounded-lg border border-green-900/40 bg-green-950/20 p-3">
              <p className="flex items-center gap-1 text-[10px] tracking-wider text-green-300 uppercase">
                Pagos
                <InfoTip title="Pagos" align="right">
                  <PagosHelpContent debtorLabel={debtorLabel} />
                </InfoTip>
              </p>
              <p className="text-lg font-bold text-white">
                {formatMXN(data.totalPayments)}
              </p>
            </div>
          </div>

          {unappliedPayments.length > 0 && (
            <div className="rounded-lg border border-amber-900/40 bg-amber-950/20 p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] font-semibold tracking-wider text-amber-300 uppercase">
                    Pagos sin aplicar · Saldo a favor
                  </p>
                  <p className="text-lg font-bold text-white">
                    {formatMXN(unappliedTotal)}
                  </p>
                </div>
                <p className="max-w-[260px] text-right text-[11px] text-amber-200/80">
                  Estos pagos aún no reducen el saldo {unappliedBalanceOwner}.
                  Para usarlos, abre la cuenta y elige “Aplicar saldo a favor”.
                </p>
              </div>
              <ul className="mt-3 divide-y divide-amber-900/30">
                {[...unappliedPayments].reverse().map((payment) => (
                  <li key={payment.paymentId} className="py-2 text-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="font-semibold text-white">
                            {formatMXN(payment.amount)}
                          </span>
                          <Badge color="warning">
                            Saldo a favor {formatMXN(payment.remainingAmount)}
                          </Badge>
                        </div>
                        <p className="mt-0.5 text-xs text-gray-400">
                          {formatHumanDate(payment.paymentDate)}
                          {" · "}
                          {METHOD_LABELS[payment.paymentMethod] ??
                            payment.paymentMethod}
                          {" · "}
                          {payment.folio
                            ? `Folio ${payment.folio}`
                            : "Sin folio"}
                          {payment.receiverEntityId != null
                            ? ` · ${
                                creditorNames.get(payment.receiverEntityId) ??
                                `Entidad ${payment.receiverEntityId}`
                              }`
                            : ""}
                        </p>
                        {payment.appliedAmount > 0 && (
                          <p className="mt-0.5 text-[11px] text-gray-500">
                            Aplicado {formatMXN(payment.appliedAmount)}
                          </p>
                        )}
                        {payment.note && (
                          <p className="mt-0.5 truncate text-[11px] text-gray-500">
                            {payment.note}
                          </p>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {movementRows.length === 0 ? (
            <p className="text-sm text-gray-400">
              Sin movimientos para {debtorName} en el rango elegido.
            </p>
          ) : (
            <ul className="divide-y divide-gray-700">
              {[...movementRows].reverse().map((row, idx) => {
                const { movement: m, effect, totalAfter } = row;
                const isPayment =
                  m.movementType === "PAYMENT" && m.paymentId != null;
                const isActivePayment =
                  isPayment && m.paymentStatus === "ACTIVE";
                const confirming =
                  isPayment && confirmingPaymentId === m.paymentId;

                return (
                  <li
                    key={`${m.movementDate}-${m.amount}-${idx}`}
                    className="py-2 text-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1">
                          <Badge color="gray">
                            {statementRowLabel(m.movementType)}
                          </Badge>
                          <span className="text-[11px] text-gray-400">
                            {creditorNames.get(m.creditorEntityId) ??
                              `Entidad ${m.creditorEntityId}`}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-gray-400">
                          {formatHumanDate(m.movementDate)}
                          {m.folio ? ` · ${m.folio}` : ""}
                          {" · Saldo total después: "}
                          {formatMXN(totalAfter)}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <span className="font-semibold text-white">
                          {formatStatementMovementEffect(effect)}
                        </span>
                        {isActivePayment && !confirming && (
                          <Button
                            size="xs"
                            color="red"
                            onClick={() =>
                              setConfirmingPaymentId(m.paymentId ?? null)
                            }
                            disabled={cancelPayment.isPending}
                          >
                            Cancelar pago
                          </Button>
                        )}
                        {isPayment && m.paymentStatus === "CANCELLED" && (
                          <Badge color="gray">Cancelado</Badge>
                        )}
                      </div>
                    </div>
                    {confirming && m.paymentId != null && (
                      <ReportPaymentCancel
                        paymentId={m.paymentId}
                        folio={m.folio}
                        isSubmitting={cancelPayment.isPending}
                        onConfirm={() => handleCancel(m.paymentId!, m.folio)}
                        onBack={() => setConfirmingPaymentId(null)}
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
};

interface ReportPaymentCancelProps {
  paymentId: number;
  folio?: string | null;
  isSubmitting: boolean;
  onConfirm: () => void;
  onBack: () => void;
}

const ReportPaymentCancel = ({
  paymentId,
  folio,
  isSubmitting,
  onConfirm,
  onBack,
}: ReportPaymentCancelProps) => {
  const { data: applications = [], isLoading } =
    usePaymentApplications(paymentId);
  const impact = summarizeCancelImpact(applications);

  return (
    <div className="mt-2 rounded-md border border-red-300 bg-red-50 p-2 text-xs text-red-800 dark:border-red-800 dark:bg-red-900/30 dark:text-red-200">
      <p className="font-medium">
        ¿Cancelar este pago? Esta acción revierte sus aplicaciones.
      </p>
      {isLoading ? (
        <Spinner size="sm" />
      ) : impact.debts > 0 ? (
        <p className="mt-1">
          Se reactivarán {impact.debts} deudas por {formatMXN(impact.total)}{" "}
          total · folio {folio ?? "sin folio"}
        </p>
      ) : (
        <p className="mt-1">
          No hay deudas aplicadas · folio {folio ?? "sin folio"}
        </p>
      )}
      <div className="mt-2 flex gap-2">
        <Button
          size="xs"
          color="red"
          onClick={onConfirm}
          disabled={isSubmitting}
        >
          Sí, cancelar
        </Button>
        <Button size="xs" color="gray" onClick={onBack} disabled={isSubmitting}>
          Atrás
        </Button>
      </div>
    </div>
  );
};
