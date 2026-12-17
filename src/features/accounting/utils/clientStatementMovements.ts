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
  return movements.map((movement) => {
    const effect = statementMovementEffect(movement);
    running = roundMoney(running + effect);
    return { movement, effect, totalAfter: running };
  });
};

export const formatStatementMovementEffect = (effect: number): string => {
  if (Math.abs(effect) < 0.005) return formatMXN(0);
  return effect > 0 ? `+${formatMXN(effect)}` : formatMXN(effect);
};
