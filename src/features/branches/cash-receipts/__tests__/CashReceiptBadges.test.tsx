import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import {
  PendingDayBadge,
  ReceiptMethodBadge,
  ReceiptStatusBadge,
} from "../components/CashReceiptBadges";

describe("CashReceiptBadges", () => {
  it("shows receipt, method and pending day labels", () => {
    render(
      <div>
        <ReceiptStatusBadge status="CONFIRMED" />
        <ReceiptStatusBadge status="VOIDED" />
        <ReceiptMethodBadge method="CASH" />
        <ReceiptMethodBadge method="DEPOSIT" />
        <PendingDayBadge status="COVERED" />
        <PendingDayBadge status="MISSING_REPORT" />
        <PendingDayBadge status="PENDING" />
      </div>,
    );

    expect(screen.getByText("Confirmada")).toBeTruthy();
    expect(screen.getByText("Anulada")).toBeTruthy();
    expect(screen.getByText("Efectivo")).toBeTruthy();
    expect(screen.getByText("Depósito")).toBeTruthy();
    expect(screen.getByText("Recibido")).toBeTruthy();
    expect(screen.getByText("Sin reporte")).toBeTruthy();
    expect(screen.getByText("Pendiente")).toBeTruthy();
  });
});
