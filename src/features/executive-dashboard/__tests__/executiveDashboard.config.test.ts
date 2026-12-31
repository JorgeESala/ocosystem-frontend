import { describe, expect, it } from "vitest";
import {
  EXECUTIVE_UNIT_CONFIGS,
  getExecutiveDashboardBusinesses,
  hasExecutiveDashboardAccess,
} from "@/features/executive-dashboard/config/executiveDashboard.config";

describe("executive dashboard configuration", () => {
  it("lists only units supported by the executive summary", () => {
    expect(EXECUTIVE_UNIT_CONFIGS.map(({ code }) => code)).toEqual([
      "BRANCHES",
      "LIVE_CHICKEN",
      "EGG",
    ]);
    expect(
      getExecutiveDashboardBusinesses(["EGG", "PIG", "REMOVED", "BRANCHES"]),
    ).toEqual(["BRANCHES", "EGG"]);
  });

  it("requires an admin, multiple permissions, and a supported unit", () => {
    expect(
      hasExecutiveDashboardAccess({
        role: "ADMIN",
        allowedBusinesses: ["BRANCHES", "LIVE_CHICKEN"],
      }),
    ).toBe(true);
    expect(
      hasExecutiveDashboardAccess({
        role: "ADMIN",
        allowedBusinesses: ["EGG"],
      }),
    ).toBe(false);
    expect(
      hasExecutiveDashboardAccess({
        role: "ADMIN",
        allowedBusinesses: ["EGG", "REMOVED"],
      }),
    ).toBe(true);
    expect(
      hasExecutiveDashboardAccess({
        role: "ADMIN",
        allowedBusinesses: ["REMOVED", "OTHER"],
      }),
    ).toBe(false);
    expect(
      hasExecutiveDashboardAccess({
        role: "ADMIN",
        allowedBusinesses: ["PIG", "VEGETABLES"],
      }),
    ).toBe(false);
    expect(
      hasExecutiveDashboardAccess({
        role: "MANAGER",
        allowedBusinesses: ["BRANCHES", "LIVE_CHICKEN"],
      }),
    ).toBe(false);
    expect(hasExecutiveDashboardAccess(null)).toBe(false);
    expect(hasExecutiveDashboardAccess(undefined)).toBe(false);
  });
});
