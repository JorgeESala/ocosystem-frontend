import { describe, expect, it } from "vitest";
import type { ClientStatementMovement } from "../api/client-summary.api";
import {
  buildStatementMovementTotals,
  formatStatementMovementEffect,
  statementMovementEffect,
} from "./clientStatementMovements";

const movement = (
  overrides: Partial<ClientStatementMovement>,
): ClientStatementMovement => ({
  accountsPayableId: 1,
  creditorEntityId: 2,
  movementDate: "2026-09-01",
  movementType: "CHARGE",
  balanceBefore: 0,
  amount: 0,
  balanceAfter: 0,
  folio: null,
  note: null,
  paymentId: null,
  paymentStatus: null,
  ...overrides,
});

describe("statementMovementEffect", () => {
  it("derives the debt effect from the account balance change", () => {
    expect(
      statementMovementEffect(
        movement({
          movementType: "CHARGE",
          balanceBefore: 0,
          balanceAfter: 1000,
          amount: 1000,
        }),
      ),
    ).toBe(1000);
    expect(
      statementMovementEffect(
        movement({
          movementType: "PAYMENT",
          balanceBefore: 1000,
          balanceAfter: 400,
          amount: 600,
        }),
      ),
    ).toBe(-600);
    expect(
      statementMovementEffect(
        movement({
          movementType: "REVERSAL",
          balanceBefore: 400,
          balanceAfter: 1000,
          amount: -600,
        }),
      ),
    ).toBe(600);
    expect(
      statementMovementEffect(
        movement({
          movementType: "ADJUSTMENT",
          balanceBefore: 1000,
          balanceAfter: 850,
          amount: 150,
        }),
      ),
    ).toBe(-150);
  });

  it("falls back to the stored amount sign when balances are missing", () => {
    expect(
      statementMovementEffect(
        movement({
          movementType: "PAYMENT",
          balanceBefore: null,
          balanceAfter: null,
          amount: 600,
        }),
      ),
    ).toBe(-600);
    expect(
      statementMovementEffect(
        movement({
          movementType: "REVERSAL",
          balanceBefore: null,
          balanceAfter: null,
          amount: -600,
        }),
      ),
    ).toBe(600);
    expect(
      statementMovementEffect(
        movement({
          movementType: "CHARGE",
          balanceBefore: null,
          balanceAfter: null,
          amount: 500,
        }),
      ),
    ).toBe(500);
  });
});

describe("buildStatementMovementTotals", () => {
  it("builds a branch-wide running balance from the opening balance", () => {
    const rows = buildStatementMovementTotals(
      [
        movement({
          movementType: "CHARGE",
          balanceBefore: 0,
          balanceAfter: 500,
          amount: 500,
        }),
        movement({
          accountsPayableId: 2,
          movementType: "PAYMENT",
          balanceBefore: 700,
          balanceAfter: 400,
          amount: 300,
        }),
        movement({
          accountsPayableId: 2,
          movementType: "REVERSAL",
          balanceBefore: 400,
          balanceAfter: 700,
          amount: -300,
        }),
      ],
      1000,
    );

    expect(rows.map((row) => row.effect)).toEqual([500, -300, 300]);
    expect(rows.map((row) => row.totalAfter)).toEqual([1500, 1200, 1500]);
  });

  it("keeps cancelled payment pairs netting to zero", () => {
    const rows = buildStatementMovementTotals(
      [
        movement({
          movementType: "PAYMENT",
          balanceBefore: 500,
          balanceAfter: 0,
          amount: 500,
          paymentId: 9,
          paymentStatus: "CANCELLED",
        }),
        movement({
          movementType: "REVERSAL",
          balanceBefore: 0,
          balanceAfter: 500,
          amount: -500,
        }),
      ],
      1000,
    );

    expect(rows.map((row) => row.totalAfter)).toEqual([500, 1000]);
  });

  it("rounds running totals to cents", () => {
    const rows = buildStatementMovementTotals(
      [
        movement({
          balanceBefore: 0,
          balanceAfter: 0.1,
          amount: 0.1,
        }),
      ],
      0.2,
    );

    expect(rows[0].totalAfter).toBe(0.3);
  });

  it("hides zero-value synthetic charges", () => {
    const rows = buildStatementMovementTotals(
      [
        movement({
          movementType: "CHARGE",
          balanceBefore: 0,
          balanceAfter: 0,
          amount: 0,
        }),
        movement({
          movementType: "PAYMENT",
          balanceBefore: 500,
          balanceAfter: 200,
          amount: 300,
        }),
      ],
      500,
    );

    expect(rows).toHaveLength(1);
    expect(rows[0].movement.movementType).toBe("PAYMENT");
    expect(rows[0].totalAfter).toBe(200);
  });
});

describe("formatStatementMovementEffect", () => {
  it("shows a plus or minus sign without direction words", () => {
    expect(formatStatementMovementEffect(1000)).toBe("+$1,000.00");
    expect(formatStatementMovementEffect(-600)).toBe("-$600.00");
    expect(formatStatementMovementEffect(0)).toBe("$0.00");
  });
});
