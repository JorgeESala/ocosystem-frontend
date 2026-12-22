import { useAuth } from "../context/AuthContext";
import { hasPermission, type Permission } from "../auth/permissions";

export function usePermissions() {
  const { user } = useAuth();
  const role = user?.role ?? null;
  const isAdmin = role === "ADMIN";
  return {
    role,
    isAdmin,
    can: (permission: Permission) => hasPermission(role, permission),
  };
}
