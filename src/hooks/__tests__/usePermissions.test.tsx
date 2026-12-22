import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { PERMISSIONS } from "@/auth/permissions";
import { usePermissions } from "../usePermissions";

const authState = vi.hoisted(() => ({
  user: null as { role: string } | null,
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ user: authState.user }),
}));

describe("usePermissions", () => {
  beforeEach(() => {
    authState.user = null;
  });

  it("exposes admin permissions", () => {
    authState.user = { role: "ADMIN" };

    const { result } = renderHook(() => usePermissions());

    expect(result.current.isAdmin).toBe(true);
    expect(result.current.role).toBe("ADMIN");
    expect(result.current.can(PERMISSIONS.BRANCH_REPORTS_OVERVIEW_KPIS)).toBe(
      true,
    );
    expect(result.current.can(PERMISSIONS.BRANCH_REPORTS_EXPORT_FULL)).toBe(
      true,
    );
  });

  it("exposes restricted permissions for managers and users", () => {
    authState.user = { role: "MANAGER" };

    const { result, rerender } = renderHook(() => usePermissions());

    expect(result.current.isAdmin).toBe(false);
    expect(result.current.can(PERMISSIONS.BRANCH_REPORTS_RANKING)).toBe(true);
    expect(result.current.can(PERMISSIONS.BRANCH_REPORTS_OVERVIEW_KPIS)).toBe(
      false,
    );

    authState.user = { role: "USER" };
    rerender();

    expect(result.current.can(PERMISSIONS.BRANCH_REPORTS_RANKING)).toBe(true);
    expect(result.current.can(PERMISSIONS.BRANCH_REPORTS_EXPORT_FULL)).toBe(
      false,
    );
  });

  it("denies everything without a user", () => {
    const { result } = renderHook(() => usePermissions());

    expect(result.current.isAdmin).toBe(false);
    expect(result.current.role).toBeNull();
    expect(result.current.can(PERMISSIONS.BRANCH_REPORTS_RANKING)).toBe(false);
  });
});
