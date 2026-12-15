import { describe, expect, it } from "vitest";
import { mapBatchItem, mapBranchSale } from "../api";

describe("mapBatchItem", () => {
  it("usa la disponibilidad calculada por el servidor con bajas descontadas", () => {
    const batch = mapBatchItem({
      id: 1,
      branchId: 1,
      cedisId: 1,
      cedisName: null,
      kgTotal: "200",
      pricePerKg: "34",
      priceTotal: "1000",
      avgChickenWeight: "2",
      date: "2026-10-01",
      provider: "Proveedor",
      chickenQuantity: 20,
      soldQuantity: "5",
      adjustedQuantity: "3",
      remainingQuantity: "12",
      availableCost: "600",
    } as never);

    expect(batch.soldQuantity).toBe(5);
    expect(batch.adjustedQuantity).toBe(3);
    expect(batch.remainingQuantity).toBe(12);
    expect(batch.availableCost).toBe(600);
  });

  it("calcula la disponibilidad si el servidor no envía el campo", () => {
    const batch = mapBatchItem({
      id: 1,
      branchId: 1,
      cedisId: 1,
      cedisName: null,
      kgTotal: "200",
      pricePerKg: "34",
      priceTotal: "1000",
      avgChickenWeight: "2",
      date: "2026-10-01",
      provider: "Proveedor",
      chickenQuantity: 20,
      soldQuantity: "5",
      adjustedQuantity: "3",
    } as never);

    expect(batch.remainingQuantity).toBe(12);
  });
});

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
