import React, { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeadCell,
  TableRow,
  Button,
} from "flowbite-react";
import { type Batch, type BranchesBatchSale } from "../../../services/api";
import { BatchSummary } from "./BatchSummary";
import SaleEntryForm from "../../../components/SaleEntryForm";
import { getCuentaKey } from "./utils/cuenta";

interface Props {
  sales: BranchesBatchSale[];
  adjustments: any[];
  batch: Batch;
  cuentaCounts: Map<string, number>;
}

const CoverageStatus = ({
  sale,
  branchId,
}: {
  sale: BranchesBatchSale;
  branchId: number | null;
}) => {
  const { slug } = useParams();
  if (sale.cashReceiptId) {
    return (
      <Link
        to={`/business/${slug}/conciliacion?receipt=${sale.cashReceiptId}`}
        className="inline-flex items-center gap-1 text-xs font-medium text-emerald-300 hover:text-emerald-200"
        title="Cubierta por una recepción de efectivo"
      >
        <span className="h-2 w-2 rounded-full bg-emerald-400" />
        Entrega #{sale.cashReceiptId}
      </Link>
    );
  }
  if (sale.officeReceived) {
    return (
      <span
        className="inline-flex items-center gap-1 text-xs text-slate-400"
        title="Marcada como recibida antes del control de recepciones"
      >
        <span className="h-2 w-2 rounded-full bg-slate-400" />
        Recibida manualmente
      </span>
    );
  }
  return (
    <Link
      to={`/business/${slug}/conciliacion?branch=${branchId ?? ""}`}
      className="inline-flex items-center gap-1 text-xs font-medium text-rose-300 hover:text-rose-200"
      title="Sin recepción de efectivo registrada"
    >
      <span className="h-2 w-2 rounded-full bg-rose-400" />
      Sin entrega
    </Link>
  );
};

// --- Genera color dinámico del texto ---
function getMermaColor(value: number, target = 0.25) {
  const diff = value - target;
  if (Math.abs(diff) < 0.02) return "#E3A008"; // amarillo-400
  if (value < target) {
    const intensity = Math.min(1, (target - value) / target);
    const g = Math.floor(180 + intensity * 40);
    return `rgb(30, ${g}, 30)`; // verde dinámico
  }
  const intensity = Math.min(1, (value - target) / target);
  const r = Math.floor(180 + intensity * 40);
  return `rgb(${r}, 40, 40)`; // rojo dinámico
}

export const BatchSalesTable: React.FC<Props> = ({
  sales,
  adjustments,
  batch,
  cuentaCounts,
}) => {
  const [selectedSale, setSelectedSale] = useState<BranchesBatchSale | null>(
    null,
  );
  const [isFormOpen, setIsFormOpen] = useState(false);
  const isCedis = batch.branchId === 6;

  const handleEditSale = (sale: BranchesBatchSale) => {
    setSelectedSale(sale);
    setIsFormOpen(true);
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setSelectedSale(null);
  };

  return (
    <div className="mt-2">
      {/* Desktop: tabla */}
      {sales.length > 0 && (
        <div className="hidden overflow-x-auto md:block">
          <Table striped>
            <TableHead>
              <TableRow className="text-center">
                <TableHeadCell>Fecha</TableHeadCell>
                <TableHeadCell>
                  {isCedis ? "Cliente" : "Encargado"}
                </TableHeadCell>
                <TableHeadCell>Pollos Vendidos</TableHeadCell>
                <TableHeadCell>Kilos Vendidos</TableHeadCell>
                <TableHeadCell>Kilos de Tripa</TableHeadCell>
                <TableHeadCell>Total Venta</TableHeadCell>
                <TableHeadCell>Promedio de kg</TableHeadCell>
                <TableHeadCell>Precio promedio/kg</TableHeadCell>
                <TableHeadCell>Merma sin tripa</TableHeadCell>
                <TableHeadCell>Merma con tripa</TableHeadCell>
                <TableHeadCell>Acciones</TableHeadCell>
              </TableRow>
            </TableHead>
            <TableBody className="divide-y text-center">
              {sales.map((s) => {
                // Mantenemos tus fórmulas intactas
                const merma = batch.avgChickenWeight
                  ? (s.quantitySold * batch.avgChickenWeight -
                      s.kgGut -
                      s.kgTotal) /
                    s.quantitySold
                  : null;
                const mermaConTripa = batch.avgChickenWeight
                  ? batch.avgChickenWeight - s.kgTotal / s.quantitySold
                  : null;

                // -> NUEVO: Mapeo de estado para legibilidad de UI (Asumiendo que viene de tu BD)
                const isReceived = s.officeReceived ?? false;

                return (
                  <TableRow key={s.id}>
                    {/* -> MODIFICADO: Agregamos el Status Dot al lado de la fecha */}
                    <TableCell>
                      <div className="flex flex-col items-center gap-1">
                        <span>
                          {new Date(`${s.date}T00:00:00`).toLocaleDateString(
                            "es-MX",
                          )}
                        </span>
                        <CoverageStatus sale={s} branchId={batch.branchId} />
                      </div>
                    </TableCell>

                    <TableCell>
                      {isCedis ? s.clientName : s.employeeName}
                    </TableCell>
                    <TableCell>{s.quantitySold}</TableCell>
                    <TableCell>{s.kgTotal.toFixed(2)} kg</TableCell>
                    <TableCell>{s.kgGut.toFixed(2)} kg</TableCell>
                    <TableCell>
                      ${Number(s.saleTotal).toLocaleString("es-MX")}
                    </TableCell>
                    <TableCell>
                      {(s.kgTotal / s.quantitySold).toFixed(3)} kg
                    </TableCell>
                    <TableCell>
                      ${(s.saleTotal / s.kgTotal).toFixed(3)}
                    </TableCell>

                    <TableCell>
                      {merma !== null ? (
                        <span style={{ color: getMermaColor(merma) }}>
                          {merma.toFixed(3)} kg
                        </span>
                      ) : (
                        "Información incompleta"
                      )}
                    </TableCell>
                    <TableCell>
                      {mermaConTripa !== null ? (
                        <span style={{ color: getMermaColor(mermaConTripa) }}>
                          {mermaConTripa.toFixed(3)} kg
                        </span>
                      ) : (
                        "Información incompleta"
                      )}
                    </TableCell>

                    {/* -> MODIFICADO: Deshabilitar botón si ya fue recibido */}
                    <TableCell>
                      <div className="flex flex-col items-center gap-1">
                        <Button
                          size="xs"
                          onClick={() => handleEditSale(s)}
                          disabled={isReceived}
                          color={isReceived ? "gray" : "info"}
                        >
                          {isReceived ? "Bloqueado" : "Editar"}
                        </Button>
                        {(() => {
                          if (isReceived) return null;
                          const count =
                            cuentaCounts.get(getCuentaKey(s, batch)) ?? 0;
                          if (count <= 1) return null;
                          return (
                            <span
                              className="rounded-full bg-red-900/40 px-2 py-0.5 text-[10px] font-medium text-red-200"
                              title={`Parte de una cuenta con ${count} ventas. Registra la recepción del efectivo en Conciliación.`}
                            >
                              Parte de cuenta ({count})
                            </span>
                          );
                        })()}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {sales.length === 0 && adjustments.length === 0 && (
        <div className="py-2 text-center text-gray-400">Sin ventas</div>
      )}

      {/* Mobile */}
      <div className="space-y-2 md:hidden">
        {sales.length > 0 &&
          sales.map((s) => {
            return (
              <div
                key={s.id}
                className="relative rounded-md bg-gray-800 p-2 text-white shadow"
              >
                {/* -> NUEVO: Indicador visual rápido también en móvil (esquina superior derecha) */}
                <div className="absolute top-2 right-2">
                  <CoverageStatus sale={s} branchId={batch.branchId} />
                </div>

                <div>
                  Fecha:{" "}
                  {new Date(`${s.date}T00:00:00`).toLocaleDateString("es-MX")}
                </div>
                <div>Pollos Vendidos: {s.quantitySold}</div>
                <div>Encargado: {s.employeeName || "No asignado"}</div>
                <div>Kilos Vendidos: {s.kgTotal.toFixed(2)} kg</div>
                <div>Kilos de Tripa: {s.kgGut.toFixed(2)} kg</div>
                <div>
                  Total Venta: ${Number(s.saleTotal).toLocaleString("es-MX")}
                </div>
                <div>
                  Promedio: {(s.kgTotal / s.quantitySold).toFixed(3)} kg
                </div>
                <div>Precio/kg: ${(s.saleTotal / s.kgTotal).toFixed(3)}</div>
              </div>
            );
          })}

        {adjustments.length > 0 && (
          <div className="mt-2 space-y-2">
            <h4 className="text-sm font-semibold text-red-400">
              Bajas / Ajustes ({adjustments.length})
            </h4>
            {adjustments.map((adj: any) => (
              <div
                key={adj.id}
                className="rounded-md bg-red-900/30 p-2 text-red-200 shadow"
              >
                <div>
                  Fecha:{" "}
                  {adj.adjustmentDate
                    ? new Date(
                        `${adj.adjustmentDate}T00:00:00`,
                      ).toLocaleDateString("es-MX")
                    : "-"}
                </div>
                <div>Motivo: {adj.reason || "Sin motivo"}</div>
                <div>Cantidad: {adj.quantity} aves</div>
                <div>Peso: {adj.weight ? `${adj.weight} kg` : "-"}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {isFormOpen && selectedSale && (
        <SaleEntryForm
          batch={batch}
          existingSale={selectedSale}
          onClose={handleCloseForm}
          onSuccess={() => {}}
        />
      )}

      {adjustments.length > 0 && (
        <div className="mt-4">
          <h4 className="mb-2 text-sm font-semibold text-red-400">
            Bajas / Ajustes ({adjustments.length})
          </h4>
          <div className="overflow-x-auto">
            <Table striped>
              <TableHead>
                <TableRow className="text-center">
                  <TableHeadCell>Fecha</TableHeadCell>
                  <TableHeadCell>Motivo</TableHeadCell>
                  <TableHeadCell>Cantidad (aves)</TableHeadCell>
                  <TableHeadCell>Peso (kg)</TableHeadCell>
                </TableRow>
              </TableHead>
              <TableBody className="divide-y text-center">
                {adjustments.map((adj: any) => (
                  <TableRow key={adj.id} className="bg-red-900/20">
                    <TableCell className="text-red-200">
                      {adj.adjustmentDate
                        ? new Date(
                            `${adj.adjustmentDate}T00:00:00`,
                          ).toLocaleDateString("es-MX")
                        : "-"}
                    </TableCell>
                    <TableCell className="text-red-200">
                      {adj.reason || "Sin motivo"}
                    </TableCell>
                    <TableCell className="font-semibold text-red-200">
                      {adj.quantity} aves
                    </TableCell>
                    <TableCell className="text-red-200">
                      {adj.weight ? `${adj.weight} kg` : "-"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      <BatchSummary batch={batch} sales={sales} />
    </div>
  );
};
