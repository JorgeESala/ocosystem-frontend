import type { ClientStatementMovement } from "../api/client-summary.api";
import { formatMXN } from "@/utils/moneyNumbers";

export interface StatementMovementTotal {
  movement: ClientStatementMovement;
  effect: number;
  totalAfter: number;
}

const roundMoney = (value: number): number =>
  Math.round((value + Number.EPSILON) * 100) / 100;

export const statementMovementEffect = (
  movement: ClientStatementMovement,
): number => {
  if (movement.balanceBefore != null && movement.balanceAfter != null) {
    return roundMoney(movement.balanceAfter - movement.balanceBefore);
  }
  if (
    movement.movementType === "PAYMENT" ||
    movement.movementType === "COMPENSATION" ||
    movement.movementType === "REVERSAL"
  ) {
    return roundMoney(-movement.amount);
  }
  return roundMoney(movement.amount);
};

export const buildStatementMovementTotals = (
  movements: ClientStatementMovement[],
  openingBalance: number,
): StatementMovementTotal[] => {
  let running = roundMoney(openingBalance);
  const rows: StatementMovementTotal[] = [];
  for (const movement of movements) {
    const effect = statementMovementEffect(movement);
    if (movement.movementType === "CHARGE" && effect === 0) continue;
    running = roundMoney(running + effect);
    rows.push({ movement, effect, totalAfter: running });
  }
  return rows;
};

export const formatStatementMovementEffect = (effect: number): string => {
  if (Math.abs(effect) < 0.005) return formatMXN(0);
  return effect > 0 ? `+${formatMXN(effect)}` : formatMXN(effect);
};
