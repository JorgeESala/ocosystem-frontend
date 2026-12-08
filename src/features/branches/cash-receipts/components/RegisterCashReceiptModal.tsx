import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Checkbox,
  Datepicker,
  Label,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  Select,
  Textarea,
  TextInput,
} from "flowbite-react";
import { useDrivers } from "@/features/employee/api/employees.queries";
import { extractErrorMessage } from "@/features/accounting/utils/errorMessage";
import { formatHumanDate, toLocalDateString } from "@/utils/date.utils";
import { formatMXN } from "@/utils/moneyNumbers";
import type { Branch } from "@/features/branches/branch/types";
import {
  useCashReceiptPreview,
  useCreateCashReceipt,
} from "../api/cashReceipts.queries";
import { cashReceiptsApi } from "../api/cashReceipts.api";
import type {
  CashReceiptMethod,
  CashReceiptSettings,
  CashReceiptLineRequest,
  CreateCashReceiptRequest,
} from "../types";
import {
  balanceAfter,
  balanceStatus,
  difference,
  formatSignedMXN,
  methodLongLabel,
  receiptBalanceStatusLabel,
} from "../utils/cashReceiptMath";
import { ReceiptMethodBadge } from "./CashReceiptBadges";

interface Props {
  open: boolean;
  onClose: () => void;
  branches: Branch[];
  settings: CashReceiptSettings[];
  initialBranchId?: number | null;
  initialPeriodStart?: string | null;
  initialPeriodEnd?: string | null;
  onSaved: () => void;
}

const toDate = (iso: string | null | undefined): Date | null => {
  if (!iso) return null;
  return new Date(`${iso}T00:00:00`);
};

const yesterday = () => {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  return date;
};

const weekAgo = () => {
  const date = new Date();
  date.setDate(date.getDate() - 7);
  return date;
};

export default function RegisterCashReceiptModal({
  open,
  onClose,
  branches,
  settings,
  initialBranchId,
  initialPeriodStart,
  initialPeriodEnd,
  onSaved,
}: Props) {
  const createReceipt = useCreateCashReceipt();
  const driversQuery = useDrivers();
  const [branchId, setBranchId] = useState<number | null>(null);
  const [periodStart, setPeriodStart] = useState<Date | null>(null);
  const [periodEnd, setPeriodEnd] = useState<Date | null>(null);
  const [receivedDate, setReceivedDate] = useState<Date | null>(null);
  const [pickupDate, setPickupDate] = useState<Date | null>(null);
  const [method, setMethod] = useState<CashReceiptMethod>("CASH");
  const [receivedCash, setReceivedCash] = useState("");
  const [driverId, setDriverId] = useState("");
  const [bankReference, setBankReference] = useState("");
  const [notes, setNotes] = useState("");
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [lineAmounts, setLineAmounts] = useState<Record<string, string>>({});
  const [differenceConfirmed, setDifferenceConfirmed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [clientRequestId, setClientRequestId] = useState("");
  const [datesDiffer, setDatesDiffer] = useState(false);
  const [dateExceptionReason, setDateExceptionReason] = useState("");
  const [warningOpen, setWarningOpen] = useState(false);
  const [pendingPayload, setPendingPayload] =
    useState<CreateCashReceiptRequest | null>(null);
  const [isCheckingSales, setIsCheckingSales] = useState(false);

  const periodStartIso = periodStart ? toLocalDateString(periodStart) : null;
  const periodEndIso = periodEnd ? toLocalDateString(periodEnd) : null;
  const previewQuery = useCashReceiptPreview(
    branchId,
    periodStartIso,
    periodEndIso,
  );
  const preview = previewQuery.data;

  const selectedBranch = branches.find((branch) => branch.id === branchId);
  const setting = settings.find((item) => item.branchId === branchId);
  const drivers = driversQuery.data ?? [];

  useEffect(() => {
    if (!open) return;
    const defaultEnd = initialPeriodEnd
      ? toDate(initialPeriodEnd)
      : yesterday();
    const defaultStart = initialPeriodStart
      ? toDate(initialPeriodStart)
      : weekAgo();
    setBranchId(initialBranchId ?? branches[0]?.id ?? null);
    setPeriodStart(defaultStart);
    setPeriodEnd(defaultEnd);
    const now = new Date();
    setReceivedDate(now);
    setPickupDate(now);
    setDatesDiffer(false);
    setDateExceptionReason("");
    setReceivedCash("");
    setDriverId("");
    setBankReference("");
    setNotes("");
    setShowBreakdown(false);
    setLineAmounts({});
    setDifferenceConfirmed(false);
    setError(null);
    setWarningOpen(false);
    setPendingPayload(null);
    setClientRequestId(crypto.randomUUID());
  }, [open, initialBranchId, initialPeriodStart, initialPeriodEnd, branches]);

  useEffect(() => {
    if (!open) return;
    const defaultMethod = setting?.defaultReceiptMethod ?? "CASH";
    setMethod(defaultMethod);
    if (defaultMethod === "DEPOSIT") {
      setPickupDate(null);
      setDriverId("");
      setDatesDiffer(false);
      setDateExceptionReason("");
    } else if (!pickupDate && receivedDate) {
      setPickupDate(receivedDate);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branchId, setting?.defaultReceiptMethod, open]);

  useEffect(() => {
    if (!datesDiffer && receivedDate) {
      setPickupDate(receivedDate);
    }
  }, [datesDiffer, receivedDate]);

  useEffect(() => {
    setLineAmounts({});
    setDifferenceConfirmed(false);
  }, [preview?.periodStart, preview?.periodEnd, preview?.expectedCash]);

  const expected = preview?.expectedCash ?? 0;
  const previousBalance = preview?.previousBalance ?? 0;
  const received = Number(receivedCash) || 0;
  const diff = difference(received, expected);
  const newBalance = balanceAfter(previousBalance, diff);
  const newStatus = balanceStatus(newBalance);
  const lineTotal = useMemo(
    () =>
      Object.values(lineAmounts).reduce(
        (sum, value) => sum + (Number(value) || 0),
        0,
      ),
    [lineAmounts],
  );
  const hasLineAmounts = Object.values(lineAmounts).some(
    (value) => value.trim() !== "",
  );
  const lineMismatch =
    hasLineAmounts && Math.abs(lineTotal - received) > 0.01;
  const needsDifferenceConfirmation = Math.abs(diff) > 1;
  const datesValid =
    periodEnd != null &&
    receivedDate != null &&
    receivedDate.getTime() >= periodEnd.getTime() &&
    (method === "DEPOSIT" || pickupDate != null) &&
    (!datesDiffer ||
      (pickupDate != null &&
        pickupDate.getTime() >= periodEnd.getTime() &&
        pickupDate.getTime() <= receivedDate.getTime() &&
        dateExceptionReason.trim() !== ""));
  const canSubmit =
    branchId != null &&
    periodStart != null &&
    periodEnd != null &&
    receivedDate != null &&
    datesValid &&
    receivedCash.trim() !== "" &&
    received >= 0 &&
    !lineMismatch &&
    !previewQuery.isLoading &&
    preview != null &&
    (!needsDifferenceConfirmation || differenceConfirmed);

  const handleMethodChange = (next: CashReceiptMethod) => {
    setMethod(next);
    if (next === "DEPOSIT") {
      setPickupDate(null);
      setDriverId("");
      setDatesDiffer(false);
      setDateExceptionReason("");
    } else if (receivedDate) {
      setPickupDate(receivedDate);
    }
  };

  const handleDatesDifferChange = (checked: boolean) => {
    setDatesDiffer(checked);
    if (!checked) {
      setDateExceptionReason("");
      setPickupDate(receivedDate);
    }
  };

  const buildPayload = (): CreateCashReceiptRequest | null => {
    if (
      !canSubmit ||
      branchId == null ||
      !periodStartIso ||
      !periodEndIso ||
      !receivedDate
    ) {
      return null;
    }
    const lines: CashReceiptLineRequest[] = hasLineAmounts
      ? Object.entries(lineAmounts)
          .filter(([, value]) => value.trim() !== "")
          .map(([businessUnitId, value]) => ({
            businessUnitId: Number(businessUnitId) || null,
            receivedCash: Number(value) || 0,
          }))
      : [];
    return {
      branchId,
      periodStart: periodStartIso,
      periodEnd: periodEndIso,
      pickupDate:
        method === "CASH" && pickupDate
          ? toLocalDateString(pickupDate)
          : null,
      receivedDate: toLocalDateString(receivedDate),
      receivedMethod: method,
      receivedCash: received,
      driverId: method === "CASH" && driverId ? Number(driverId) : null,
      bankReference: method === "DEPOSIT" ? bankReference : null,
      notes,
      clientRequestId,
      allowDifferentDates: method === "CASH" ? datesDiffer : false,
      dateExceptionReason:
        method === "CASH" && datesDiffer
          ? dateExceptionReason.trim()
          : null,
      lines,
    };
  };

  const submitPayload = (payload: CreateCashReceiptRequest) => {
    setError(null);
    createReceipt.mutate(payload, {
      onSuccess: () => {
        onSaved();
        onClose();
      },
      onError: (mutationError) => setError(extractErrorMessage(mutationError)),
    });
  };

  const handleSubmit = async () => {
    if (isCheckingSales || createReceipt.isPending) return;
    const payload = buildPayload();
    if (!payload || branchId == null) return;
    const checkDate =
      method === "CASH" ? pickupDate ?? receivedDate : receivedDate;
    if (checkDate) {
      setIsCheckingSales(true);
      try {
        const check = await cashReceiptsApi.salesCheck(
          branchId,
          toLocalDateString(checkDate),
        );
        if (!check.hasSales) {
          setPendingPayload(payload);
          setWarningOpen(true);
          return;
        }
      } catch {
        // The warning is advisory; continue if the check cannot be performed.
      } finally {
        setIsCheckingSales(false);
      }
    }
    submitPayload(payload);
  };

  const confirmWarning = () => {
    const payload = pendingPayload;
    setWarningOpen(false);
    setPendingPayload(null);
    if (payload) {
      submitPayload(payload);
    }
  };

  const cancelWarning = () => {
    setWarningOpen(false);
    setPendingPayload(null);
  };

  return (
    <>
    <Modal show={open} onClose={onClose} size="4xl">
      <ModalHeader>Registrar recepción</ModalHeader>
      <ModalBody className="space-y-5">
        {error && <Alert color="failure">{error}</Alert>}
        {previewQuery.isError && (
          <Alert color="warning">
            No se pudo calcular el esperado del periodo. Revisa las fechas.
          </Alert>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label>Sucursal</Label>
            <Select
              value={branchId ?? ""}
              onChange={(event) =>
                setBranchId(
                  event.target.value ? Number(event.target.value) : null,
                )
              }
            >
              <option value="">Seleccionar sucursal</option>
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <Label>Forma de recepción</Label>
            <div className="mt-1 grid grid-cols-2 gap-2">
              {(["CASH", "DEPOSIT"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => handleMethodChange(value)}
                  className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                    method === value
                      ? "border-cyan-500 bg-cyan-500/15 text-cyan-200"
                      : "border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500"
                  }`}
                >
                  {methodLongLabel(value)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <Label>Inicio del periodo</Label>
            <Datepicker
              language="es-MX"
              value={periodStart ?? undefined}
              maxDate={new Date()}
              onChange={setPeriodStart}
            />
          </div>

          <div>
            <Label>Fin del periodo</Label>
            <Datepicker
              language="es-MX"
              value={periodEnd ?? undefined}
              minDate={periodStart ?? undefined}
              maxDate={new Date()}
              onChange={setPeriodEnd}
            />
          </div>

          <div>
            <Label>Fecha de recepción</Label>
            <Datepicker
              language="es-MX"
              value={receivedDate ?? undefined}
              maxDate={new Date()}
              onChange={setReceivedDate}
            />
          </div>

          {method === "CASH" ? (
            <>
              <div>
                <Label>Fecha de recogida</Label>
                <Datepicker
                  language="es-MX"
                  value={pickupDate ?? undefined}
                  minDate={periodEnd ?? undefined}
                  maxDate={receivedDate ?? new Date()}
                  onChange={setPickupDate}
                  disabled={!datesDiffer}
                />
                <label className="mt-2 flex items-center gap-2 text-xs text-slate-400">
                  <Checkbox
                    checked={datesDiffer}
                    onChange={(event) =>
                      handleDatesDifferChange(event.target.checked)
                    }
                  />
                  La recogida fue en otra fecha
                </label>
                {!datesDiffer && (
                  <p className="mt-1 text-[11px] text-slate-500">
                    Se usa la misma fecha de recepción.
                  </p>
                )}
                {datesDiffer && (
                  <div className="mt-2">
                    <Label>Motivo de la fecha distinta</Label>
                    <Textarea
                      rows={2}
                      value={dateExceptionReason}
                      onChange={(event) =>
                        setDateExceptionReason(event.target.value)
                      }
                      placeholder="Explica por qué la recogida fue otro día"
                    />
                  </div>
                )}
              </div>
              <div>
                <Label>Chofer</Label>
                <Select
                  value={driverId}
                  onChange={(event) => setDriverId(event.target.value)}
                >
                  <option value="">Sin chofer</option>
                  {drivers.map((driver) => (
                    <option key={driver.id} value={driver.id}>
                      {driver.name}
                    </option>
                  ))}
                </Select>
              </div>
            </>
          ) : (
            <div>
              <Label>Referencia o folio del depósito</Label>
              <TextInput
                value={bankReference}
                onChange={(event) => setBankReference(event.target.value)}
                placeholder="Opcional"
              />
            </div>
          )}
        </div>

        {preview && (
          <div className="space-y-4 rounded-2xl border border-slate-700 bg-slate-900/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
                  Esperado del periodo
                </p>
                <p className="text-2xl font-semibold text-white">
                  {formatMXN(expected)}
                </p>
                <p className="text-xs text-slate-400">
                  Ventas {formatMXN(preview.expectedSales)} − gastos{" "}
                  {formatMXN(preview.expectedExpenses)}
                </p>
              </div>
              <ReceiptMethodBadge method={method} />
            </div>

            {preview.missingReportDays > 0 && (
              <Alert color="warning">
                {preview.missingReportDays}{" "}
                {preview.missingReportDays === 1 ? "día" : "días"} sin reporte
                POS. El esperado puede estar incompleto.
              </Alert>
            )}

            <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
              <div>
                <Label>Monto recibido</Label>
                <TextInput
                  type="number"
                  min={0}
                  step="0.01"
                  value={receivedCash}
                  onChange={(event) => {
                    setReceivedCash(event.target.value);
                    setDifferenceConfirmed(false);
                  }}
                  placeholder="0.00"
                />
              </div>
              <Button
                color="light"
                onClick={() => {
                  setReceivedCash(expected.toFixed(2));
                  setDifferenceConfirmed(false);
                }}
              >
                Igual al esperado
              </Button>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-700 p-3">
                <p className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                  Diferencia de esta recepción
                </p>
                <p
                  className={`mt-1 font-mono text-lg font-semibold ${
                    Math.abs(diff) <= 1
                      ? "text-emerald-300"
                      : diff < 0
                        ? "text-rose-300"
                        : "text-amber-300"
                  }`}
                >
                  {formatSignedMXN(diff)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-700 p-3">
                <p className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                  Saldo anterior
                </p>
                <p className="mt-1 font-mono text-lg text-slate-200">
                  {formatMXN(previousBalance)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-700 p-3">
                <p className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                  Saldo acumulado
                </p>
                <p
                  className={`mt-1 font-mono text-lg font-semibold ${
                    newStatus === "CUADRA"
                      ? "text-emerald-300"
                      : newStatus === "FALTANTE"
                        ? "text-rose-300"
                        : "text-amber-300"
                  }`}
                >
                  {formatMXN(newBalance)}
                </p>
                <p className="text-[10px] text-slate-500">
                  {receiptBalanceStatusLabel(newStatus)}
                </p>
              </div>
            </div>

            {needsDifferenceConfirmation && (
              <label className="flex items-center gap-2 text-sm text-amber-200">
                <Checkbox
                  checked={differenceConfirmed}
                  onChange={(event) =>
                    setDifferenceConfirmed(event.target.checked)
                  }
                />
                Confirmo que revisé la diferencia antes de guardar.
              </label>
            )}

            <button
              type="button"
              className="text-sm font-medium text-cyan-300 hover:text-cyan-200"
              onClick={() => setShowBreakdown((value) => !value)}
            >
              {showBreakdown ? "Ocultar" : "Ver"} desglose por unidad de negocio
            </button>

            {showBreakdown && (
              <div className="space-y-2 rounded-xl border border-slate-700 p-3">
                {preview.lines.length === 0 && (
                  <p className="text-sm text-slate-400">
                    No hay ventas ni gastos por unidad en este periodo.
                  </p>
                )}
                {preview.lines.map((line) => {
                  const key = String(line.businessUnitId ?? 0);
                  return (
                    <div
                      key={key}
                      className="grid items-center gap-2 sm:grid-cols-[1fr_120px_140px]"
                    >
                      <span className="text-sm text-slate-200">
                        {line.businessUnitName}
                      </span>
                      <span className="font-mono text-xs text-slate-400">
                        Esperado {formatMXN(line.expectedCash)}
                      </span>
                      <TextInput
                        type="number"
                        min={0}
                        step="0.01"
                        sizing="sm"
                        placeholder="0.00"
                        value={lineAmounts[key] ?? ""}
                        onChange={(event) =>
                          setLineAmounts((current) => ({
                            ...current,
                            [key]: event.target.value,
                          }))
                        }
                      />
                    </div>
                  );
                })}
                {hasLineAmounts && (
                  <p
                    className={`text-xs ${
                      lineMismatch ? "text-rose-300" : "text-emerald-300"
                    }`}
                  >
                    Suma del desglose: {formatMXN(lineTotal)} · Recibido:{" "}
                    {formatMXN(received)}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        <div>
          <Label>Notas</Label>
          <Textarea
            rows={2}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Opcional"
          />
        </div>

        {selectedBranch && (
          <p className="text-xs text-slate-500">
            Forma habitual de {selectedBranch.name}:{" "}
            {methodLongLabel(setting?.defaultReceiptMethod ?? "CASH")}
          </p>
        )}
      </ModalBody>

      <ModalFooter>
        <Button color="gray" onClick={onClose}>
          Cancelar
        </Button>
        <Button
          onClick={handleSubmit}
          disabled={!canSubmit || createReceipt.isPending || isCheckingSales}
        >
          Confirmar recepción
        </Button>
      </ModalFooter>
    </Modal>

    <Modal show={warningOpen} onClose={cancelWarning} size="md">
      <ModalHeader>Ventas no registradas</ModalHeader>
      <ModalBody>
        <p className="text-sm text-slate-300">
          No hay ventas registradas para esta sucursal el{" "}
          <strong>
            {pendingPayload
              ? formatHumanDate(
                  pendingPayload.pickupDate ?? pendingPayload.receivedDate,
                )
              : ""}
          </strong>
          .
        </p>
        <p className="mt-2 text-sm text-slate-400">
          Revisa si la venta del día ya fue capturada. Puedes continuar; la
          recepción se guardará normalmente.
        </p>
      </ModalBody>
      <ModalFooter>
        <Button color="gray" onClick={cancelWarning}>
          Cancelar
        </Button>
        <Button color="warning" onClick={confirmWarning}>
          Continuar
        </Button>
      </ModalFooter>
    </Modal>
    </>
  );
}
