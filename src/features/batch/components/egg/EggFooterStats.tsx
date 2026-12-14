import type { BatchResponseDTO } from "../../types.batch";
import { StatItem } from "../common/StatItem";
import { AllySaleSummary } from "../common/AllySaleSummary";
import { formatMXN } from "@/utils/moneyNumbers";
import { EggQuantityDisplay } from "./EggQuantityDisplay";
import { HiInformationCircle } from "react-icons/hi";
const AuditStatWithTooltip: React.FC<{
  label: string;
  value: React.ReactNode;
  className?: string;
  tooltipTitle: string;
  tooltipDesc: React.ReactNode;
}> = ({ label, value, className, tooltipTitle, tooltipDesc }) => (
  <div className="group relative flex cursor-help flex-col border-r border-gray-700 pr-4 last:border-r-0">
    <div className="flex items-center gap-1">
      <span className="text-[10px] tracking-wider text-gray-500 uppercase">
        {label}
      </span>
      <HiInformationCircle className="text-[11px] text-gray-600 transition-colors group-hover:text-blue-400" />
    </div>
    <span className={`font-medium ${className || "text-white"}`}>{value}</span>

    {/* Contenedor del Tooltip Flotante */}
    <div className="absolute bottom-full left-0 z-50 mb-2 hidden w-80 rounded-lg border border-gray-800 bg-gray-950 p-3 text-[11px] leading-relaxed font-normal text-gray-300 shadow-xl group-hover:block">
      <p className="mb-1 border-b border-gray-800 pb-1 font-semibold text-white">
        {tooltipTitle}
      </p>
      <div className="space-y-1.5">{tooltipDesc}</div>
    </div>
  </div>
);

export const EggFooterStats: React.FC<{ batch: BatchResponseDTO }> = ({
  batch,
}) => {
  const initialPieces = Number(batch.initialQuantity || 0);
  const soldPieces = Number(batch.soldQuantity || 0);
  const adjustedPieces = Number(batch.adjustedQuantity || 0);
  const allyQuantity = Number(batch.allyQuantity || 0);
  const allySalesAmount = Number(batch.allySalesAmount || 0);
  const totalCost = Number(batch.totalAmount || 0);
  const primaryCost =
    batch.primaryCost != null
      ? Number(batch.primaryCost)
      : totalCost - allySalesAmount;
  const totalSales = Number(batch.totalSalesAmount || 0);
  const realSales =
    batch.realSalesAmount != null
      ? Number(batch.realSalesAmount)
      : totalSales - allySalesAmount;
  const realSoldPieces =
    batch.realSoldQuantity != null
      ? Number(batch.realSoldQuantity)
      : Math.max(0, soldPieces - allyQuantity);
  const salesCount = Number(batch.salesCount || 0);

  const breakageIndex =
    initialPieces > 0 ? (adjustedPieces / initialPieces) * 100 : 0;

  const avgSalePricePerPiece =
    realSoldPieces > 0 ? realSales / realSoldPieces : 0;

  const costPerPiece = initialPieces > 0 ? primaryCost / initialPieces : 0;

  const piecesOut = soldPieces + adjustedPieces;
  const proportionalCost = piecesOut * costPerPiece;

  const realProfit = realSales - proportionalCost;

  return (
    <div className="mt-4 rounded-lg border border-gray-700 bg-gray-900/50 p-5 text-xs font-medium text-gray-300">
      <div className="flex flex-col items-stretch justify-between gap-6 md:flex-row">
        {/* BLOQUE IZQUIERDO: Estructura Grid responsiva de 2 filas */}
        <div className="flex-1 space-y-4">
          <AllySaleSummary
            unitType="EGG"
            quantity={allyQuantity}
            salesAmount={allySalesAmount}
          />
          <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* Fila 1: Cantidades y totales de Dinero */}
            <StatItem
              label="Total Vendido"
              value={<EggQuantityDisplay totalPieces={realSoldPieces} />}
            />

            <StatItem
              label="Total Ventas ($)"
              value={formatMXN(realSales)}
              className="font-semibold text-green-400"
            />

            <StatItem
              label="Ventas Registradas"
              value={`${salesCount} venta${salesCount !== 1 ? "s" : ""}`}
              className="text-blue-400"
            />

            <StatItem
              label="Precio Prom. Venta"
              value={`${formatMXN(avgSalePricePerPiece)} /pz`}
              className="text-gray-300"
            />

            {/* Fila 2: Control de Mermas y Alertas */}
            <StatItem
              label="Total Bajas (Mermas)"
              value={<EggQuantityDisplay totalPieces={adjustedPieces} />}
            />

            {/* KPI de Auditoría Operativa con Tooltip */}
            <AuditStatWithTooltip
              label="Índice de Bajas"
              value={`${breakageIndex.toFixed(2)}%`}
              className={
                breakageIndex > 1.5
                  ? "font-semibold text-red-400"
                  : "text-gray-400"
              }
              tooltipTitle="Control de Bajas en Almacén"
              tooltipDesc={
                <>
                  <p>
                    Porcentaje de piezas que se han dado de baja por cualquier
                    motivo (daño, rotura, podredumbre, merma o consumo) respecto
                    al inventario inicial. Si supera el 1.5%, indica un problema
                    de manejo en bodega.
                  </p>
                  <p className="mt-1 font-semibold text-gray-400">Fórmula:</p>
                  <p className="rounded bg-gray-900 px-1 py-0.5 font-mono text-[10px] text-blue-400">
                    (Piezas de Baja / Piezas Iniciales) × 100
                  </p>
                  <p className="mt-1 text-[10px] leading-tight text-gray-500">
                    Ej. Actual: ({adjustedPieces} pzs / {initialPieces} pzs) ×
                    100 = {breakageIndex.toFixed(2)}%.
                  </p>
                </>
              }
            />
          </div>
        </div>

        {/* BLOQUE DERECHO: Utilidad Proporcional en Vivo (Mismo diseño de alto impacto que el pollo) */}
        <div className="flex min-w-[200px] flex-col items-end justify-end gap-3 border-t border-gray-700 pt-4 text-right md:border-t-0 md:border-l md:pt-0 md:pl-8">
          <div className="group relative cursor-help text-right">
            <div className="flex items-center justify-end gap-1">
              <span className="block text-[10px] tracking-wider text-gray-500 uppercase">
                Inversión Total
              </span>
              <HiInformationCircle className="text-[11px] text-gray-600 transition-colors group-hover:text-blue-400" />
            </div>
            <span className="mt-1 block text-lg font-semibold text-white">
              {formatMXN(primaryCost)}
            </span>
            <div className="absolute right-0 bottom-full z-50 mb-2 hidden w-72 rounded-lg border border-gray-800 bg-gray-950 p-3 text-left text-[11px] leading-relaxed font-normal text-gray-300 shadow-xl group-hover:block">
              <p className="mb-1 border-b border-gray-800 pb-1 font-semibold text-white">
                Detalle de la inversión
              </p>
              <p>Es lo que pagamos por la remesa menos la venta del aliado.</p>
              <p className="mt-1 text-[10px] leading-tight text-gray-400">
                Pagado: {formatMXN(totalCost)} − Venta Aliado:{" "}
                {formatMXN(allySalesAmount)} = {formatMXN(primaryCost)}
              </p>
            </div>
          </div>
          <div className="group relative cursor-help">
            <div className="flex items-center justify-end gap-1">
              <span className="block text-[10px] tracking-wider text-gray-500 uppercase">
                Ganancia Proporcional
              </span>
              <HiInformationCircle className="text-[11px] text-gray-600 transition-colors group-hover:text-blue-400" />
            </div>
            <span
              className={`mt-1 block text-2xl font-bold tracking-tight ${realProfit >= 0 ? "text-blue-400" : "text-red-500"}`}
            >
              {formatMXN(realProfit)}
            </span>

            {/* Tooltip de la Utilidad de Huevo */}
            <div className="absolute right-0 bottom-full z-50 mb-2 hidden w-80 rounded-lg border border-gray-800 bg-gray-950 p-3 text-left text-[11px] leading-relaxed font-normal text-gray-300 shadow-xl group-hover:block">
              <p className="mb-1 border-b border-gray-800 pb-1 font-semibold text-white">
                Análisis de Utilidad en Vivo
              </p>
              <p className="mb-1">
                Resta el costo proporcional de las piezas ya despachadas (tanto
                vendidas como dadas de baja) a las ventas reales.
              </p>
              <p className="mt-1 font-semibold text-gray-400">Fórmula:</p>
              <p className="rounded bg-gray-900 px-1 py-0.5 font-mono text-[10px] text-blue-400">
                Ventas Reales - [(Piezas Vendidas + Bajas) × Costo/Pz]
              </p>
              <p className="mt-1 text-[10px] leading-tight text-gray-500">
                Ej. Actual: {formatMXN(realSales)} - ({piecesOut} pzs ×{" "}
                {formatMXN(costPerPiece)}/pz) = {formatMXN(realProfit)}.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
