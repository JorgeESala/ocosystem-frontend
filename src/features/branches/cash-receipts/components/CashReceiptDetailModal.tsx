import { useEffect, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Label,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeadCell,
  TableRow,
  Textarea,
} from "flowbite-react";
import { formatHumanDate } from "@/utils/date.utils";
import { formatMXN } from "@/utils/moneyNumbers";
import { extractErrorMessage } from "@/features/accounting/utils/errorMessage";
import { useAuthRole } from "@/hooks/useAuthRole";
import {
  useCashReceiptDetail,
  useVoidCashReceipt,
} from "../api/cashReceipts.queries";
import type { CashReceipt } from "../types";
import {
  balanceStatus,
  formatSignedMXN,
  methodLongLabel,
  receiptBalanceStatusLabel,
} from "../utils/cashReceiptMath";
import { ReceiptMethodBadge, ReceiptStatusBadge } from "./CashReceiptBadges";

interface Props {
  open: boolean;
  receiptId: number | null;
  onClose: () => void;
  onVoided: () => void;
}

const Row = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="flex items-start justify-between gap-4 border-b border-slate-800 py-2 text-sm">
    <span className="text-slate-400">{label}</span>
    <span className="text-right text-slate-100">{value}</span>
  </div>
);

const formatUnitList = (names: string[]): string => {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} y ${names[names.length - 1]}`;
};

const breakdownSummary = (receipt: CashReceipt) => {
  const hasCaptured = receipt.lines.some((line) => line.receivedCash != null);
  const missingLines = receipt.lines.filter(
    (line) => line.receivedCash == null,
  );
  const capturedTotal = receipt.lines.reduce(
    (sum, line) => sum + (line.receivedCash ?? 0),
    0,
  );
  const missingAmount = Math.max(receipt.receivedCash - capturedTotal, 0);
  const status: "COMPLETE" | "PARTIAL" | "NONE" = !hasCaptured
    ? "NONE"
    : missingLines.length > 0 || missingAmount > 0.01
      ? "PARTIAL"
      : "COMPLETE";
  return {
    status,
    missingLines,
    missingAmount,
    missingUnits: missingLines
      .map((line) => line.businessUnitName)
      .filter(Boolean),
    units: receipt.lines.map((line) => line.businessUnitName).filter(Boolean),
  };
};

export default function CashReceiptDetailModal({
  open,
  receiptId,
  onClose,
  onVoided,
}: Props) {
  const detailQuery = useCashReceiptDetail(open ? receiptId : null);
  const voidMutation = useVoidCashReceipt();
  const { isAdmin } = useAuthRole();
  const [showVoid, setShowVoid] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setShowVoid(false);
      setReason("");
      setError(null);
    }
  }, [open]);

  const receipt: CashReceipt | undefined = detailQuery.data;
  const breakdown = receipt ? breakdownSummary(receipt) : null;

  const breakdownNotice = (() => {
    if (!receipt || !breakdown || breakdown.status === "COMPLETE") {
      return null;
    }
    if (breakdown.status === "NONE") {
      const units = breakdown.units.length
        ? ` (${breakdown.units.join(", ")})`
        : "";
      return {
        badge: "Sin desglose",
        title: "No se registró el desglose por unidad",
        body: `Esta recepción se registró solo con el monto total. No se capturó cuánto dinero llegó por unidad de negocio${units}. Por eso el detalle por unidad aparece con —, pero el total recibido sí está incluido en los reportes.`,
      };
    }
    const units = formatUnitList(breakdown.missingUnits);
    const missingPhrase = units
      ? `falta el recibido de ${units}.`
      : "falta repartir parte del monto entre las unidades.";
    const pendingPhrase =
      breakdown.missingAmount > 0.01
        ? ` Faltan ${formatMXN(breakdown.missingAmount)} por asignar a una unidad.`
        : "";
    return {
      badge: "Desglose parcial",
      title: "El desglose por unidad está incompleto",
      body: `Se capturó cuánto llegó de algunas unidades, pero ${missingPhrase} El total recibido es ${formatMXN(receipt.receivedCash)}.${pendingPhrase}`,
    };
  })();

  const handleVoid = () => {
    if (!receipt) return;
    setError(null);
    voidMutation.mutate(
      { id: receipt.id, reason },
      {
        onSuccess: () => {
          setShowVoid(false);
          onVoided();
          onClose();
        },
        onError: (mutationError) =>
          setError(extractErrorMessage(mutationError)),
      },
    );
  };

  return (
    <Modal show={open} onClose={onClose} size="4xl">
      <ModalHeader>Detalle de recepción</ModalHeader>
      <ModalBody>
        {detailQuery.isLoading && (
          <div className="flex justify-center py-10">
            <Spinner size="lg" />
          </div>
        )}
        {detailQuery.isError && (
          <Alert color="failure">No se pudo cargar la recepción.</Alert>
        )}
        {receipt && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <ReceiptStatusBadge status={receipt.status} />
              <ReceiptMethodBadge method={receipt.receivedMethod} />
              {breakdownNotice && (
                <Badge color="warning">{breakdownNotice.badge}</Badge>
              )}
              <span className="text-sm text-slate-400">
                {receipt.branchName}
              </span>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Row
                  label="Periodo"
                  value={`${formatHumanDate(receipt.periodStart)} – ${formatHumanDate(receipt.periodEnd)}`}
                />
                <Row
                  label="Recibido en oficina"
                  value={formatHumanDate(receipt.receivedDate)}
                />
                {receipt.pickupDate && (
                  <Row
                    label="Recogido en sucursal"
                    value={formatHumanDate(receipt.pickupDate)}
                  />
                )}
                {receipt.pickupDate &&
                  receipt.pickupDate !== receipt.receivedDate && (
                    <Row
                      label="Motivo de fecha distinta"
                      value={receipt.dateExceptionReason ?? "—"}
                    />
                  )}
                <Row
                  label="Forma"
                  value={methodLongLabel(receipt.receivedMethod)}
                />
                {receipt.driverName && (
                  <Row label="Chofer" value={receipt.driverName} />
                )}
                {receipt.bankReference && (
                  <Row label="Referencia" value={receipt.bankReference} />
                )}
              </div>
              <div>
                <Row
                  label="Esperado del periodo"
                  value={formatMXN(receipt.expectedCash)}
                />
                <Row label="Recibido" value={formatMXN(receipt.receivedCash)} />
                <Row
                  label="Diferencia de esta recepción"
                  value={
                    <span
                      className={
                        Math.abs(receipt.difference) <= 1
                          ? "text-emerald-300"
                          : "text-amber-300"
                      }
                    >
                      {formatSignedMXN(receipt.difference)}
                    </span>
                  }
                />
                <Row
                  label="Saldo anterior"
                  value={formatMXN(receipt.previousBalance)}
                />
                <Row
                  label="Saldo acumulado"
                  value={
                    <span
                      className={
                        balanceStatus(receipt.balanceAfter) === "CUADRA"
                          ? "text-emerald-300"
                          : "text-rose-300"
                      }
                    >
                      {formatMXN(receipt.balanceAfter)} ·{" "}
                      {receiptBalanceStatusLabel(
                        balanceStatus(receipt.balanceAfter),
                      )}
                    </span>
                  }
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-700 p-3">
                <p className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                  Ventas del periodo
                </p>
                <p className="font-mono text-lg text-slate-100">
                  {formatMXN(receipt.expectedSales)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-700 p-3">
                <p className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                  Gastos del periodo
                </p>
                <p className="font-mono text-lg text-slate-100">
                  {formatMXN(receipt.expectedExpenses)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-700 p-3">
                <p className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                  Registrado por
                </p>
                <p className="text-sm text-slate-100">
                  {receipt.receivedByName ?? "—"}
                </p>
              </div>
            </div>

            {breakdownNotice && (
              <div
                data-testid="receipt-breakdown-notice"
                className="space-y-1 rounded-xl border border-amber-500/40 bg-amber-950/30 p-3 text-sm text-amber-100"
              >
                <p className="font-semibold text-amber-50">
                  {breakdownNotice.title}
                </p>
                <p className="text-amber-100/90">{breakdownNotice.body}</p>
              </div>
            )}

            {receipt.lines.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-slate-800">
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableHeadCell>Unidad</TableHeadCell>
                      <TableHeadCell>Esperado</TableHeadCell>
                      <TableHeadCell>Recibido</TableHeadCell>
                      <TableHeadCell>Diferencia</TableHeadCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {receipt.lines.map((line) => (
                      <TableRow
                        key={`${line.businessUnitId ?? 0}`}
                        className={
                          line.receivedCash == null
                            ? "bg-amber-950/20"
                            : undefined
                        }
                      >
                        <TableCell>{line.businessUnitName}</TableCell>
                        <TableCell>{formatMXN(line.expectedCash)}</TableCell>
                        <TableCell
                          className={
                            line.receivedCash == null
                              ? "font-semibold text-amber-200"
                              : undefined
                          }
                        >
                          {line.receivedCash == null
                            ? "—"
                            : formatMXN(line.receivedCash)}
                        </TableCell>
                        <TableCell>
                          {line.difference == null
                            ? "—"
                            : formatSignedMXN(line.difference)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}

            {receipt.notes && (
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-sm text-slate-300">
                {receipt.notes}
              </div>
            )}

            {receipt.status === "VOIDED" && (
              <Alert color="failure">
                Anulada{" "}
                {receipt.voidedAt
                  ? formatHumanDate(new Date(receipt.voidedAt))
                  : ""}
                {receipt.voidReason ? ` · ${receipt.voidReason}` : ""}
              </Alert>
            )}

            {error && <Alert color="failure">{error}</Alert>}

            {showVoid && receipt.status === "CONFIRMED" && (
              <div className="space-y-2 rounded-xl border border-rose-900/50 bg-rose-950/20 p-3">
                <Label>Motivo de la anulación</Label>
                <Textarea
                  rows={2}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                />
                <p className="text-xs text-rose-200">
                  Se revertirán las ventas cubiertas por esta recepción.
                </p>
              </div>
            )}
          </div>
        )}
      </ModalBody>
      <ModalFooter>
        {receipt?.status === "CONFIRMED" && isAdmin && !showVoid && (
          <Button color="red" onClick={() => setShowVoid(true)}>
            Anular recepción
          </Button>
        )}
        {showVoid && (
          <>
            <Button color="gray" onClick={() => setShowVoid(false)}>
              Cancelar
            </Button>
            <Button
              color="red"
              onClick={handleVoid}
              disabled={!reason.trim() || voidMutation.isPending}
            >
              Confirmar anulación
            </Button>
          </>
        )}
        <Button color="gray" onClick={onClose}>
          Cerrar
        </Button>
      </ModalFooter>
    </Modal>
  );
}
