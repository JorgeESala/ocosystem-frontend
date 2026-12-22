import { describe, expect, it } from "vitest";
import { PERMISSIONS, ROLE_PERMISSIONS, hasPermission } from "../permissions";

const overviewPermissions = [
  PERMISSIONS.BRANCH_REPORTS_OVERVIEW_KPIS,
  PERMISSIONS.BRANCH_REPORTS_OVERVIEW_TREND_CHART,
  PERMISSIONS.BRANCH_REPORTS_OVERVIEW_TOP_PRODUCTS,
];

const belowRankingPermissions = [
  PERMISSIONS.BRANCH_REPORTS_RANKING,
  PERMISSIONS.BRANCH_REPORTS_PRODUCT_ANALYTICS,
  PERMISSIONS.BRANCH_REPORTS_CATEGORY_MIX,
  PERMISSIONS.BRANCH_REPORTS_WEEKDAY_TICKETS,
];

describe("role permissions", () => {
  it("gives admins every permission", () => {
    Object.values(PERMISSIONS).forEach((permission) => {
      expect(hasPermission("ADMIN", permission)).toBe(true);
    });
  });

  it("gives managers ranking and below plus tailored export only", () => {
    belowRankingPermissions.forEach((permission) => {
      expect(hasPermission("MANAGER", permission)).toBe(true);
    });
    expect(hasPermission("MANAGER", PERMISSIONS.BRANCH_REPORTS_EXPORT)).toBe(
      true,
    );
    overviewPermissions.forEach((permission) => {
      expect(hasPermission("MANAGER", permission)).toBe(false);
    });
    expect(
      hasPermission("MANAGER", PERMISSIONS.BRANCH_REPORTS_EXPORT_FULL),
    ).toBe(false);
  });

  it("gives users ranking and below plus tailored export only", () => {
    belowRankingPermissions.forEach((permission) => {
      expect(hasPermission("USER", permission)).toBe(true);
    });
    expect(hasPermission("USER", PERMISSIONS.BRANCH_REPORTS_EXPORT)).toBe(true);
    overviewPermissions.forEach((permission) => {
      expect(hasPermission("USER", permission)).toBe(false);
    });
    expect(hasPermission("USER", PERMISSIONS.BRANCH_REPORTS_EXPORT_FULL)).toBe(
      false,
    );
  });

  it("keeps independent permission lists for managers and users", () => {
    expect(ROLE_PERMISSIONS.MANAGER).not.toBe(ROLE_PERMISSIONS.USER);
  });

  it("denies unknown or missing roles", () => {
    expect(hasPermission("GUEST", PERMISSIONS.BRANCH_REPORTS_RANKING)).toBe(
      false,
    );
    expect(hasPermission(null, PERMISSIONS.BRANCH_REPORTS_RANKING)).toBe(false);
    expect(hasPermission(undefined, PERMISSIONS.BRANCH_REPORTS_RANKING)).toBe(
      false,
    );
  });

  it("denies roles inherited from Object prototype", () => {
    ["constructor", "toString", "hasOwnProperty", "__proto__"].forEach(
      (role) => {
        expect(hasPermission(role, PERMISSIONS.BRANCH_REPORTS_RANKING)).toBe(
          false,
        );
      },
    );
  });
});
