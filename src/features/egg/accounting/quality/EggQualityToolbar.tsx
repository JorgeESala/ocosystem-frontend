import { useMemo, useState } from "react";
import { Button, Select, Spinner, Tooltip } from "flowbite-react";
import { HiDocumentText, HiTable } from "react-icons/hi";
import {
  downloadEggQualityExcel,
  downloadEggQualityPdf,
  triggerDownload,
} from "./egg-quality.api";
import type { WeeklyEggQualityRow } from "./types";

interface Props {
  rows: WeeklyEggQualityRow[];
  startDate: string;
  endDate: string;
  supplierId: number | null;
  cedisIds: number[];
  onSupplierChange: (supplierId: number | null) => void;
}

export const EggQualityToolbar = ({
  rows,
  startDate,
  endDate,
  supplierId,
  cedisIds,
  onSupplierChange,
}: Props) => {
  const [busyAction, setBusyAction] = useState<"pdf" | "xlsx" | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const suppliers = useMemo(() => {
    const map = new Map<number, string>();
    for (const row of rows) {
      if (row.supplierId != null && !map.has(row.supplierId)) {
        map.set(
          row.supplierId,
          row.supplierName ?? `Proveedor ${row.supplierId}`,
        );
      }
    }
    return Array.from(map.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name, "es"));
  }, [rows]);

  const filename = (extension: "pdf" | "xlsx") => {
    const supplierPart = supplierId == null ? "" : `-prov-${supplierId}`;
    return `nc-huevo-${startDate}_${endDate}${supplierPart}.${extension}`;
  };

  const handleExportPdf = async () => {
    setBusyAction("pdf");
    setExportError(null);
    try {
      const blob = await downloadEggQualityPdf(
        startDate,
        endDate,
        supplierId,
        cedisIds,
      );
      triggerDownload(blob, filename("pdf"));
    } catch {
      setExportError("No se pudo exportar el PDF. Intenta de nuevo.");
    } finally {
      setBusyAction(null);
    }
  };

  const handleExportExcel = async () => {
    setBusyAction("xlsx");
    setExportError(null);
    try {
      const blob = await downloadEggQualityExcel(
        startDate,
        endDate,
        supplierId,
        cedisIds,
      );
      triggerDownload(blob, filename("xlsx"));
    } catch {
      setExportError("No se pudo exportar el Excel. Intenta de nuevo.");
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="flex min-w-[220px] flex-col gap-1">
        <span className="text-xs font-medium tracking-wider text-gray-400 uppercase">
          Proveedor
        </span>
        <Select
          aria-label="Proveedor del reporte N-C"
          value={supplierId == null ? "ALL" : String(supplierId)}
          onChange={(event) => {
            const value = event.target.value;
            onSupplierChange(value === "ALL" ? null : Number(value));
          }}
        >
          <option value="ALL">Todos los proveedores</option>
          {suppliers.map((supplier) => (
            <option key={supplier.id} value={supplier.id}>
              {supplier.name}
            </option>
          ))}
        </Select>
      </div>

      <Button
        color="gray"
        onClick={handleExportPdf}
        disabled={busyAction !== null || rows.length === 0}
      >
        {busyAction === "pdf" ? (
          <Spinner size="sm" className="mr-2" />
        ) : (
          <HiDocumentText className="mr-2 h-4 w-4" />
        )}
        Exportar PDF
      </Button>

      <Button
        color="gray"
        onClick={handleExportExcel}
        disabled={busyAction !== null || rows.length === 0}
      >
        {busyAction === "xlsx" ? (
          <Spinner size="sm" className="mr-2" />
        ) : (
          <HiTable className="mr-2 h-4 w-4" />
        )}
        Exportar Excel
      </Button>

      <Tooltip
        content="El PDF y el Excel respetan el CEDIS, el proveedor y el rango de fechas seleccionados."
        placement="bottom"
      >
        <span className="mb-2 cursor-help text-xs text-gray-500">
          Monto al costo por pieza de cada remesa
        </span>
      </Tooltip>

      {exportError && (
        <p role="alert" className="w-full text-xs text-red-400">
          {exportError}
        </p>
      )}
    </div>
  );
};
