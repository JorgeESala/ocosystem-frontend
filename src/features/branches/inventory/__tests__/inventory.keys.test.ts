import { describe, it, expect } from "vitest";
import { inventoryKeys } from "../api/inventory.keys";

describe("inventoryKeys", () => {
  it("summary key sorts branch ids", () => {
    expect(inventoryKeys.summary([3, 1, 2], "2026-12-03")).toEqual([
      "inventory",
      "summary",
      [1, 2, 3],
      "2026-12-03",
    ]);
  });

  it("list key sorts branch ids and includes the range", () => {
    expect(
      inventoryKeys.list({
        branchIds: [2, 1],
        from: "2026-11-01",
        to: "2026-12-03",
      }),
    ).toEqual(["inventory", "list", [1, 2], "2026-11-01", "2026-12-03"]);
  });

  it("detail key uses the count id", () => {
    expect(inventoryKeys.detail(9)).toEqual(["inventory", "detail", 9]);
  });

  it("preview key uses branch and date", () => {
    expect(inventoryKeys.preview(4, "2026-12-03")).toEqual([
      "inventory",
      "preview",
      4,
      "2026-12-03",
    ]);
  });

  it("config key is stable", () => {
    expect(inventoryKeys.config()).toEqual(["inventory", "config"]);
  });
});
