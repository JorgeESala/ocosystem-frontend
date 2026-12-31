import { useState } from "react";
import { Alert, Button, Spinner } from "flowbite-react";
import AccountingErrorAlert from "@/features/accounting/components/AccountingErrorAlert";
import { extractErrorMessage } from "@/features/accounting/utils/errorMessage";
import {
  useCashFlowFeedAlerts,
  useDismissCashFlowFeedAlert,
} from "../api/eggCashFlow.queries";
import type {
  CashFlowFeedAlert,
  CashFlowFeedAlertReason,
  EggCashFlowUnit,
} from "../types/eggCashFlow.types";
import { formatDate } from "../utils/cashFlow.utils";

interface Props {
  unitType: EggCashFlowUnit;
}

const reasonLabels: Record<CashFlowFeedAlertReason, string> = {
  SKIPPED_CLOSED_WEEK: "Movimiento omitido: semana cerrada",
  FROZEN_CLOSED_WEEK: "Movimiento congelado: semana cerrada",
  SKIPPED_BEFORE_TRACKING: "Movimiento omitido: antes del seguimiento",
  SKIPPED_NO_SETTINGS: "Movimiento omitido: flujo sin configurar",
  PAYMENT_CANCELLED_CLOSED_WEEK: "Cobro cancelado: se registró una reversa",
};

const getSourceLabel = (alert: CashFlowFeedAlert): string => {
  const source =
    alert.sourceType === "EXPENSE"
      ? "Gasto"
      : alert.sourceType === "PAYMENT"
        ? "Cobro"
        : alert.sourceType;
  return `${source} #${alert.sourceId}`;
};

export default function CashFlowFeedAlertsPanel({ unitType }: Props) {
  const alertsQuery = useCashFlowFeedAlerts(unitType);
  const dismissAlert = useDismissCashFlowFeedAlert(unitType);
  const [dismissError, setDismissError] = useState<string | null>(null);

  if (alertsQuery.isError) {
    return (
      <AccountingErrorAlert
        error={alertsQuery.error}
        title="No se pudieron cargar los avisos"
        onRetry={() => alertsQuery.refetch()}
      />
    );
  }

  if (alertsQuery.isLoading) {
    return (
      <div
        role="status"
        aria-label="Cargando avisos"
        className="flex justify-center py-4"
      >
        <Spinner size="sm" />
      </div>
    );
  }

  const alerts = alertsQuery.data ?? [];
  if (alerts.length === 0) return null;

  return (
    <section className="space-y-3" aria-labelledby="cash-flow-feed-alerts">
      <div>
        <h2
          id="cash-flow-feed-alerts"
          className="text-lg font-semibold text-white"
        >
          Avisos
        </h2>
        <p className="text-sm text-slate-400">
          Movimientos automáticos omitidos o congelados.
        </p>
      </div>
      {dismissError && <Alert color="failure">{dismissError}</Alert>}
      <div className="space-y-2">
        {alerts.map((alert) => {
          const sourceLabel = getSourceLabel(alert);
          return (
            <Alert key={alert.id} color="warning">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <p className="font-semibold">{reasonLabels[alert.reason]}</p>
                  <p>
                    <span className="font-medium">Fecha: </span>
                    <time dateTime={alert.movementDate}>
                      {formatDate(alert.movementDate)}
                    </time>
                  </p>
                  <p>
                    <span className="font-medium">Origen: </span>
                    {sourceLabel}
                  </p>
                  <p>{alert.detail}</p>
                </div>
                <Button
                  color="light"
                  size="xs"
                  aria-label={`Descartar aviso de ${sourceLabel}`}
                  disabled={dismissAlert.isPending}
                  onClick={() => {
                    setDismissError(null);
                    dismissAlert.mutate(alert.id, {
                      onError: (error) =>
                        setDismissError(extractErrorMessage(error)),
                    });
                  }}
                >
                  Descartar
                </Button>
              </div>
            </Alert>
          );
        })}
      </div>
    </section>
  );
}
