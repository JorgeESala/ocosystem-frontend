import { describe, expect, it } from "vitest";
import {
  buildProfitScopeParams,
  deserializeProfitFilters,
  profitFiltersStorageKey,
  serializeProfitFilters,
} from "../utils/profitFiltersStorage";

const filters = {
  branchIds: [1, 2],
  startDate: new Date(2026, 8, 1),
  endDate: new Date(2026, 8, 7),
};

describe("profitFiltersStorage", () => {
  it("builds scope params and serializes the filters", () => {
    const params = buildProfitScopeParams(filters);
    expect(params.get("branches")).toBe("1,2");
    expect(params.get("start")).toBe("2026-09-01");
    expect(params.get("end")).toBe("2026-09-07");
    expect(serializeProfitFilters(filters)).toContain('"branchIds":[1,2]');
    expect(profitFiltersStorageKey("sucursales")).toBe(
      "branch-profit-filters:sucursales",
    );
  });

  it("restores valid filters and rejects invalid data", () => {
    const restored = deserializeProfitFilters(
      serializeProfitFilters(filters),
      [1, 2],
    );
    expect(restored?.branchIds).toEqual([1, 2]);
    expect(restored?.startDate).toEqual(new Date(2026, 8, 1));
    expect(restored?.endDate).toEqual(new Date(2026, 8, 7));

    expect(deserializeProfitFilters(null, [1])).toBeNull();
    expect(deserializeProfitFilters("not-json", [1])).toBeNull();
    expect(
      deserializeProfitFilters(
        JSON.stringify({ branchIds: [99], start: "2026-09-01", end: "2026-09-02" }),
        [1],
      ),
    ).toBeNull();
    expect(
      deserializeProfitFilters(
        JSON.stringify({ branchIds: [1], start: "2026-09-07", end: "2026-09-01" }),
        [1],
      ),
    ).toBeNull();
  });
});
