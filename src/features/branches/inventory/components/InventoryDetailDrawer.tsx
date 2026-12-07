import {
  Alert,
  Button,
  Drawer,
  DrawerHeader,
  DrawerItems,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeadCell,
  TableRow,
} from "flowbite-react";
import { EggQuantityDisplay } from "@/features/batch/components/egg/EggQuantityDisplay";
import { formatHumanDate } from "@/utils/date.utils";
import type { InventoryCountDTO, InventoryMovementDTO } from "../types";
import { formatCartons } from "../utils/inventory-format";
import { useInventoryCountDetail } from "../api/inventory.queries";
import InventoryStatusBadge from "./InventoryStatusBadge";

interface Props {
  countId: number | null;
  onClose: () => void;
  onEdit: (count: InventoryCountDTO) => void;
}

const cartonsText = (pieces: number | null | undefined) => (
  <>
    <span>{formatCartons(pieces)}</span> casilleros
  </>
);

function Metric({
  label,
  pieces,
  tone = "text-white",
}: {
  label: string;
  pieces: number | null | undefined;
  tone?: string;
}) {
  return (
    <div className="rounded border border-slate-700 p-3">
      <p className="text-xs text-slate-400">{label}</p>
      <div className={`mt-1 text-lg font-semibold ${tone}`}>
        {pieces == null ? "—" : cartonsText(pieces)}
      </div>
      {pieces != null && (
        <EggQuantityDisplay totalPieces={Math.abs(pieces)} className="mt-1" />
      )}
    </div>
  );
}

function MovementTable({ rows }: { rows: InventoryMovementDTO[] }) {
  if (rows.length === 0) {
    return <p className="text-sm text-slate-400">Sin movimientos.</p>;
  }
  return (
    <Table>
      <TableHead>
        <TableRow>
          <TableHeadCell>Producto</TableHeadCell>
          <TableHeadCell>Categoría</TableHeadCell>
          <TableHeadCell>Cantidad</TableHeadCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {rows.map((row, index) => (
          <TableRow key={`${row.barcode ?? row.name ?? "row"}-${index}`}>
            <TableCell>{row.name ?? row.barcode ?? "Sin nombre"}</TableCell>
            <TableCell>{row.categoryName ?? "—"}</TableCell>
            <TableCell>
              {cartonsText(row.quantityPieces)}
              <EggQuantityDisplay
                totalPieces={row.quantityPieces}
                className="mt-1"
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export default function InventoryDetailDrawer({
  countId,
  onClose,
  onEdit,
}: Props) {
  const { data: detail, isLoading, isError } = useInventoryCountDetail(countId);

  return (
    <Drawer
      open={countId !== null}
      onClose={onClose}
      position="right"
      className="w-[760px]"
    >
      <DrawerHeader title="Conteo de huevo" />
      <DrawerItems className="space-y-5">
        {isLoading && (
          <div className="flex justify-center py-10">
            <Spinner size="lg" />
          </div>
        )}
        {isError && <Alert color="failure">No se pudo cargar el conteo.</Alert>}
        {detail && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-lg font-semibold text-white">
                  {detail.count.branchName}
                </p>
                <p className="text-sm text-slate-400">
                  {formatHumanDate(detail.count.countDate)} ·{" "}
                  {detail.count.countedBy}
                </p>
              </div>
              <InventoryStatusBadge
                status={detail.count.status}
                severity={detail.count.severity}
              />
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <Metric
                label="Contado"
                pieces={detail.count.lines[0]?.countedBaseQuantity}
              />
              <Metric
                label="Esperado"
                pieces={detail.count.lines[0]?.expectedBaseQuantity}
              />
              <Metric
                label="Diferencia"
                pieces={detail.count.lines[0]?.differenceBaseQuantity}
                tone={
                  (detail.count.lines[0]?.differenceBaseQuantity ?? 0) < 0
                    ? "text-red-400"
                    : "text-amber-300"
                }
              />
            </div>

            {!detail.count.dataComplete && (
              <Alert color="warning">
                Datos incompletos. Faltan reportes de ventas:{" "}
                {detail.count.missingReportDays.join(", ")}
              </Alert>
            )}

            <div>
              <h3 className="mb-2 text-sm font-semibold text-white">
                Movimientos del periodo
              </h3>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableHeadCell>Concepto</TableHeadCell>
                    <TableHeadCell>Casilleros</TableHeadCell>
                    <TableHeadCell>Piezas</TableHeadCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  <TableRow>
                    <TableCell>Conteo anterior</TableCell>
                    <TableCell>
                      {detail.openingPieces != null
                        ? formatCartons(detail.openingPieces)
                        : "Línea base"}
                    </TableCell>
                    <TableCell>{detail.openingPieces ?? "—"}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Recepciones</TableCell>
                    <TableCell>
                      {formatCartons(detail.recordedReceiptPieces)}
                    </TableCell>
                    <TableCell>{detail.recordedReceiptPieces}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Compras no registradas</TableCell>
                    <TableCell>
                      {formatCartons(detail.purchaseAdjustmentPieces)}
                    </TableCell>
                    <TableCell>{detail.purchaseAdjustmentPieces}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Ventas</TableCell>
                    <TableCell>{formatCartons(detail.soldPieces)}</TableCell>
                    <TableCell>{detail.soldPieces}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Merma</TableCell>
                    <TableCell>{formatCartons(detail.mermaPieces)}</TableCell>
                    <TableCell>{detail.mermaPieces}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-semibold text-white">
                      Esperado
                    </TableCell>
                    <TableCell className="font-semibold text-white">
                      {detail.count.lines[0]?.expectedBaseQuantity != null
                        ? formatCartons(
                            detail.count.lines[0].expectedBaseQuantity,
                          )
                        : "—"}
                    </TableCell>
                    <TableCell className="font-semibold text-white">
                      {detail.count.lines[0]?.expectedBaseQuantity ?? "—"}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>

            <div>
              <h3 className="mb-2 text-sm font-semibold text-white">
                Recepciones por producto
              </h3>
              <MovementTable rows={detail.receipts} />
            </div>
            <div>
              <h3 className="mb-2 text-sm font-semibold text-white">
                Ventas por producto
              </h3>
              <MovementTable rows={detail.sales} />
            </div>
            <div>
              <h3 className="mb-2 text-sm font-semibold text-white">
                Merma por producto
              </h3>
              <MovementTable rows={detail.merma} />
            </div>

            <div>
              <h3 className="mb-2 text-sm font-semibold text-white">
                Historial de cambios
              </h3>
              {detail.revisions.length === 0 ? (
                <p className="text-sm text-slate-400">Sin correcciones.</p>
              ) : (
                <ul className="space-y-2">
                  {detail.revisions.map((revision) => (
                    <li
                      key={revision.id}
                      className="rounded border border-slate-700 p-2 text-sm text-slate-300"
                    >
                      <p className="font-medium text-white">
                        {revision.reason ?? "Corrección"}
                      </p>
                      <p className="text-xs text-slate-400">
                        {formatHumanDate(revision.changedAt.slice(0, 10))} ·
                        Usuario #{revision.changedBy ?? "sistema"}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {detail.count.notes && (
              <div>
                <h3 className="mb-1 text-sm font-semibold text-white">Notas</h3>
                <p className="text-sm text-slate-300">{detail.count.notes}</p>
              </div>
            )}

            <div className="flex justify-end">
              <Button onClick={() => onEdit(detail.count)}>
                Editar conteo
              </Button>
            </div>
          </>
        )}
      </DrawerItems>
    </Drawer>
  );
}
