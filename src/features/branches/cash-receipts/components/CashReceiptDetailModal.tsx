import { useEffect, useState } from "react";
import {
  Alert,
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
        onError: (mutationError) => setError(extractErrorMessage(mutationError)),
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
                <Row
                  label="Recibido"
                  value={formatMXN(receipt.receivedCash)}
                />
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
                      <TableRow key={`${line.businessUnitId ?? 0}`}>
                        <TableCell>{line.businessUnitName}</TableCell>
                        <TableCell>{formatMXN(line.expectedCash)}</TableCell>
                        <TableCell>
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
          <Button color="failure" onClick={() => setShowVoid(true)}>
            Anular recepción
          </Button>
        )}
        {showVoid && (
          <>
            <Button color="gray" onClick={() => setShowVoid(false)}>
              Cancelar
            </Button>
            <Button
              color="failure"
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
