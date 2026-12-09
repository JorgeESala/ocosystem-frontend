import { describe, expect, it } from "vitest";
import { mapBranchSale } from "../api";

describe("mapBranchSale", () => {
  it("maps the cash receipt id and office received status", () => {
    const sale = mapBranchSale({
      id: 10,
      batchId: 1,
      branchId: 1,
      employeeId: 2,
      employeeName: "Chofer",
      clientId: null,
      clientName: "Cliente",
      quantitySold: "2",
      kgTotal: "4.5",
      kgGut: "0.5",
      saleTotal: "100",
      date: "2026-10-01",
      officeReceived: true,
      cashReceiptId: 99,
    } as never);

    expect(sale.cashReceiptId).toBe(99);
    expect(sale.officeReceived).toBe(true);
    expect(sale.saleTotal).toBe(100);
  });

  it("keeps a null cash receipt id", () => {
    const sale = mapBranchSale({
      id: 10,
      batchId: 1,
      branchId: 1,
      cashReceiptId: null,
    } as never);

    expect(sale.cashReceiptId).toBeNull();
  });
});
