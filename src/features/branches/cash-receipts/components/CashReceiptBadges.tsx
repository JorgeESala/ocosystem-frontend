import { Badge } from "flowbite-react";
import type {
  CashReceiptDayStatus,
  CashReceiptMethod,
  CashReceiptStatus,
} from "../types";
import { methodLabel } from "../utils/cashReceiptMath";

export function ReceiptStatusBadge({ status }: { status: CashReceiptStatus }) {
  return (
    <Badge color={status === "VOIDED" ? "failure" : "success"}>
      {status === "VOIDED" ? "Anulada" : "Confirmada"}
    </Badge>
  );
}

export function ReceiptMethodBadge({ method }: { method: CashReceiptMethod }) {
  return (
    <Badge color={method === "DEPOSIT" ? "info" : "warning"}>
      {methodLabel(method)}
    </Badge>
  );
}

export function PendingDayBadge({ status }: { status: CashReceiptDayStatus }) {
  if (status === "COVERED") {
    return <Badge color="success">Recibido</Badge>;
  }
  if (status === "MISSING_REPORT") {
    return <Badge color="failure">Sin reporte</Badge>;
  }
  return <Badge color="warning">Pendiente</Badge>;
}
