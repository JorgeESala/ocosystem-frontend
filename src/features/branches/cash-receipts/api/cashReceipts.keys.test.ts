import { describe, expect, it } from "vitest";
import { cashReceiptKeys } from "./cashReceipts.keys";

describe("cashReceiptKeys", () => {
  it("includes the expected range in the pending key", () => {
    expect(
      cashReceiptKeys.pending(
        [1, 2],
        "2026-10-14",
        "2026-10-01",
        "2026-10-10",
      ),
    ).toEqual([
      "branch-cash-receipts",
      "pending",
      "1,2",
      "2026-10-14",
      "2026-10-01",
      "2026-10-10",
    ]);
  });

  it("uses empty strings for omitted pending values", () => {
    expect(cashReceiptKeys.pending([1])).toEqual([
      "branch-cash-receipts",
      "pending",
      "1",
      "",
      "",
      "",
    ]);
  });
});
