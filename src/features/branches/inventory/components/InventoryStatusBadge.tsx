import { Badge } from "flowbite-react";
import type { InventorySeverity, InventoryStatus } from "../types";
import { statusLabel } from "../utils/inventory-format";

interface Props {
  status: InventoryStatus | null;
  severity: InventorySeverity | null;
}

const badgeColor = (
  status: InventoryStatus | null,
  severity: InventorySeverity | null,
): "gray" | "success" | "warning" | "failure" => {
  if (status === "OK") return "success";
  if (status === "BASELINE" || status === null) return "gray";
  if (status === "DIFFERENCE") {
    return severity === "CRITICAL" ? "failure" : "warning";
  }
  return "warning";
};

export default function InventoryStatusBadge({ status, severity }: Props) {
  return (
    <Badge color={badgeColor(status, severity)}>{statusLabel(status)}</Badge>
  );
}
