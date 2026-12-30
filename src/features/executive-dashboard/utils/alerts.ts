import type {
  ExecutiveAlert,
  ExecutiveUnitCode,
} from "@/features/executive-dashboard/types/executiveDashboard.types";

export interface ExecutiveAlertInput {
  unit: ExecutiveUnitCode;
  unitName: string;
  missingPosBranches?: string[];
  cashDifferenceAvailable?: boolean;
  cashDifference?: number | null;
  cashDifferenceBranches?: string[];
  agedPayableBalance?: number | null;
  agedPayableCount?: number | null;
  receivableIncrease?: number | null;
  cashFlow?: number | null;
}

export function buildExecutiveAlerts(
  inputs: ExecutiveAlertInput[],
): ExecutiveAlert[] {
  const alerts: ExecutiveAlert[] = [];

  for (const input of inputs) {
    const missingBranches = input.missingPosBranches ?? [];
    if (missingBranches.length > 0) {
      alerts.push({
        id: `${input.unit}-missing-pos`,
        severity: "warning",
        unit: input.unitName,
        title:
          missingBranches.length === 1
            ? "Falta un reporte POS"
            : `Faltan reportes POS en ${missingBranches.length} sucursales`,
        description: missingBranches.join(", "),
      });
    }

    const differenceBranches = input.cashDifferenceBranches ?? [];
    const hasAvailableDifference =
      input.cashDifferenceAvailable === true &&
      typeof input.cashDifference === "number" &&
      Number.isFinite(input.cashDifference) &&
      input.cashDifference !== 0;
    if (hasAvailableDifference || differenceBranches.length > 0) {
      const difference =
        typeof input.cashDifference === "number" ? input.cashDifference : null;
      alerts.push({
        id: `${input.unit}-cash-difference`,
        severity: "failure",
        unit: input.unitName,
        title: "Diferencia en el cuadre de caja",
        description:
          difference !== null
            ? `Diferencia registrada: ${formatAmount(difference)}.`
            : differenceBranches.join(", "),
      });
    }

    if (
      typeof input.agedPayableBalance === "number" &&
      input.agedPayableBalance > 0
    ) {
      const count = input.agedPayableCount ?? 0;
      alerts.push({
        id: `${input.unit}-aged-payables`,
        severity: "warning",
        unit: input.unitName,
        title: "Saldo con antigüedad mayor a 30 días",
        description: `${formatAmount(input.agedPayableBalance)} en ${count} cuentas por pagar. La antigüedad no confirma vencimiento contractual.`,
      });
    }

    if (
      typeof input.receivableIncrease === "number" &&
      input.receivableIncrease > 0
    ) {
      alerts.push({
        id: `${input.unit}-receivable-increase`,
        severity: "warning",
        unit: input.unitName,
        title: "Aumentó la cartera por cobrar",
        description: `Las ventas a crédito superaron los cobros por ${formatAmount(input.receivableIncrease)} en el periodo.`,
      });
    }

    if (typeof input.cashFlow === "number" && input.cashFlow < 0) {
      alerts.push({
        id: `${input.unit}-negative-cash-flow`,
        severity: "warning",
        unit: input.unitName,
        title: "Flujo de caja neto negativo",
        description: `El flujo neto del periodo fue ${formatAmount(input.cashFlow)}.`,
      });
    }
  }

  return alerts;
}

function formatAmount(value: number): string {
  return value.toLocaleString("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0,
  });
}
