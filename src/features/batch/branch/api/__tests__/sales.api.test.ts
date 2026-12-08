import { beforeEach, describe, expect, it, vi } from "vitest";
import { http } from "@/shared/api/http";
import { salesApi } from "../sales.api";

vi.mock("@/shared/api/http", () => ({
  http: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
}));

const get = vi.mocked(http.get);
const patch = vi.mocked(http.patch);

describe("branch sales api", () => {
  beforeEach(() => {
    get.mockReset();
    patch.mockReset();
  });

  it("maps the cash receipt id from batch sales", async () => {
    get.mockResolvedValue({
      data: [
        {
          id: 1,
          batchId: 2,
          branchId: 3,
          employeeId: 4,
          employeeName: "Chofer",
          clientId: null,
          clientName: "Cliente",
          quantitySold: "2",
          kgTotal: "4",
          kgGut: "0",
          saleTotal: "100",
          date: "2026-10-01",
          officeReceived: true,
          cashReceiptId: 9,
        },
      ],
    });

    const [sale] = await salesApi.getByBatchId(2);

    expect(sale.cashReceiptId).toBe(9);
    expect(sale.officeReceived).toBe(true);
  });

  it("maps the cash receipt id from the office status response", async () => {
    patch.mockResolvedValue({
      data: {
        id: 1,
        batchId: 2,
        saleDate: "2026-10-01",
        employeeId: 4,
        employeeName: "Chofer",
        routeId: null,
        routeName: "Local",
        clientName: "Cliente",
        saleTotal: "100",
        quantity: "2",
        metadata: {},
        officeReceived: true,
        cashReceiptId: 9,
      },
    });

    const sale = await salesApi.updateOfficeStatus(1, true);

    expect(sale.cashReceiptId).toBe(9);
  });

  it("keeps a null cash receipt id from batch sales", async () => {
    get.mockResolvedValue({
      data: [
        {
          id: 1,
          batchId: 2,
          branchId: 3,
          employeeId: 4,
          employeeName: "Chofer",
          clientId: null,
          clientName: "Cliente",
          quantitySold: "2",
          kgTotal: "4",
          kgGut: "0",
          saleTotal: "100",
          date: "2026-10-01",
          officeReceived: false,
          cashReceiptId: null,
        },
      ],
    });

    const [sale] = await salesApi.getByBatchId(2);

    expect(sale.cashReceiptId).toBeNull();
  });

  it("keeps a null cash receipt id from the office status response", async () => {
    patch.mockResolvedValue({
      data: {
        id: 1,
        batchId: 2,
        saleDate: "2026-10-01",
        employeeId: 4,
        employeeName: "Chofer",
        routeId: null,
        routeName: "Local",
        clientName: "Cliente",
        saleTotal: "100",
        quantity: "2",
        metadata: {},
        officeReceived: false,
        cashReceiptId: null,
      },
    });

    const sale = await salesApi.updateOfficeStatus(1, false);

    expect(sale.cashReceiptId).toBeNull();
  });
});
