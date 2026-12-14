import { useMemo } from "react";
import {
  Badge,
  Button,
  Card,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeadCell,
  TableRow,
} from "flowbite-react";
import {
  HiChevronDown,
  HiChevronRight,
  HiChevronUp,
  HiCog,
} from "react-icons/hi";
import { formatMXN } from "@/utils/moneyNumbers";
import { DeltaBadge } from "./DeltaBadge";
import { CalculationTooltip } from "./CalculationTooltip";
import type {
  BranchRankingRow,
  BranchRankingTotals,
} from "../utils/consolidatedMetrics";
import {
  buildRankingTotals,
  needsReview,
  reviewReasons,
  REVIEW_VARIANCE_THRESHOLD_PCT,
} from "../utils/consolidatedMetrics";
import {
  formatKgValue,
  formatMoney,
  formatVariance,
} from "../utils/expectedSales";

export type RankingSortKey =
  | "chickenSales"
  | "totalSlaughtered"
  | "mermaQuantity"
  | "daysWithReport"
  | "expectedVariancePct"
  | "expectedMoneyDifference";

export interface RankingSort {
  key: RankingSortKey;
  direction: "asc" | "desc";
}

interface Props {
  rows: BranchRankingRow[];
  expectedDays: number;
  onSelectBranch: (branchId: number, branchName: string) => void;
  sort: RankingSort;
  onSortChange: (sort: RankingSort) => void;
  expectedError?: boolean;
  onRetryExpected?: () => void;
  onConfigureReference?: () => void;
}

const SORT_OPTIONS: { value: RankingSortKey; label: string }[] = [
  { value: "totalSlaughtered", label: "Pollo beneficiado" },
  { value: "chickenSales", label: "Venta de pollo" },
  { value: "expectedMoneyDifference", label: "Diferencia vs mínimo" },
  { value: "expectedVariancePct", label: "Cumplimiento" },
  { value: "mermaQuantity", label: "Merma total" },
  { value: "daysWithReport", label: "Cobertura" },
];

const formatQuantity = (value: number) =>
  value.toLocaleString("es-MX", { maximumFractionDigits: 1 });

const formatPieces = (value: number) =>
  value.toLocaleString("es-MX", { maximumFractionDigits: 0 });

const calculationProps = (row: BranchRankingRow) => ({
  scopeLabel: row.branchName,
  birdsSold: row.expectedBirdsSold,
  avgChickenWeight: row.expectedAvgChickenWeight,
  expectedKg: row.expectedKg,
  pricePerKg: row.expectedEffectivePrice,
  expectedMoney: row.expectedComparableMoney,
  moneyLabel: "Mínimo comparable",
  moneyNote:
    "Suma de kg esperados × precio de cada día con precio y monto registrado.",
  valueLabel:
    row.expectedComparableMoney != null
      ? formatMoney(row.expectedComparableMoney)
      : `${formatKgValue(row.expectedKg)} kg esperados`,
  missingProduct: !row.referenceProductBarcode,
  missingPrice: row.referencePriceMissing,
  missingAmount: row.expectedSalesWithoutReportedMoney > 0,
});

const missingMoneyLabel = (row: BranchRankingRow): string | null => {
  if (!row.expectedLoaded || row.expectedKg == null) return null;
  if (
    row.expectedComparableMoney != null &&
    row.expectedReportedMoney != null
  ) {
    return null;
  }
  if (!row.referenceProductBarcode) return "Sin producto de referencia";
  if (row.referencePriceMissing) return "Sin precio de referencia";
  if (row.expectedSalesWithoutReportedMoney > 0) return "Sin monto registrado";
  return "Sin precio de referencia";
};

const differenceColor = (value: number | null | undefined): string => {
  if (value == null) return "text-gray-500";
  return value < 0 ? "text-red-400" : "text-green-400";
};

const comparableDiffers = (
  chickenSales: number,
  comparableSale: number | null | undefined,
): boolean =>
  comparableSale != null && Math.abs(comparableSale - chickenSales) >= 0.01;

const compliancePct = (row: BranchRankingRow): number | null => {
  if (
    row.expectedKg == null ||
    row.expectedReportedKg == null ||
    row.expectedKg <= 0
  ) {
    return null;
  }
  return (row.expectedReportedKg / row.expectedKg) * 100;
};

const complianceColor = (variancePct: number | null): string => {
  if (variancePct == null) return "text-gray-400";
  const deviation = Math.abs(variancePct);
  if (deviation >= REVIEW_VARIANCE_THRESHOLD_PCT) return "text-red-400";
  if (deviation >= 5) return "text-amber-400";
  return "text-green-400";
};

const ShareBar = ({
  share,
  className = "",
}: {
  share: number;
  className?: string;
}) => (
  <div className={`flex items-center gap-2 ${className}`}>
    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-gray-700">
      <div
        className="h-full rounded-full bg-blue-500"
        style={{ width: `${Math.min(100, share)}%` }}
      />
    </div>
    <span className="text-xs text-gray-400">
      {share.toFixed(1)}% del total de pollo
    </span>
  </div>
);

const ReviewBadge = ({ row }: { row: BranchRankingRow }) => {
  if (!needsReview(row)) return null;
  const reasons = reviewReasons(row);
  return (
    <span title={reasons.join(" ")}>
      <Badge color="warning" className="w-fit">
        Revisar
      </Badge>
    </span>
  );
};

const ComplianceCell = ({
  row,
  align = "end",
  expectedError = false,
}: {
  row: BranchRankingRow;
  align?: "start" | "end";
  expectedError?: boolean;
}) => {
  const compliance = compliancePct(row);
  const alignment =
    align === "end" ? "items-end text-right" : "items-start text-left";

  if (compliance == null) {
    const missingLabel = expectedError
      ? "No se pudo cargar la venta esperada"
      : !row.expectedLoaded
        ? "Cargando kilos esperados"
        : row.expectedKg == null
          ? "Sin kilos esperados"
          : "Sin kilos vendidos";
    return (
      <div className={`flex flex-col ${alignment}`}>
        <span className="text-sm text-gray-500">—</span>
        <span className="text-xs text-gray-500">{missingLabel}</span>
      </div>
    );
  }

  return (
    <div className={`flex flex-col ${alignment}`}>
      <div className="flex items-center gap-2">
        <span
          className={`text-sm font-semibold tabular-nums ${complianceColor(
            row.expectedVariancePct,
          )}`}
        >
          {compliance.toFixed(1)}%
        </span>
        <span className="text-xs text-gray-400 tabular-nums">
          {formatVariance(row.expectedVariancePct)}
        </span>
      </div>
      <span className="text-xs text-gray-400">
        {formatKgValue(row.expectedReportedKg)} vendidos ·{" "}
        {formatKgValue(row.expectedKg)} esperados
      </span>
    </div>
  );
};

const CoverageBadge = ({
  daysWithReport,
  expectedDays,
  missing,
}: {
  daysWithReport: number;
  expectedDays: number;
  missing: boolean;
}) => {
  if (expectedDays <= 0) {
    return <span className="text-sm text-gray-500">—</span>;
  }
  if (missing) {
    return (
      <Badge color="warning" className="w-fit">
        {daysWithReport}/{expectedDays} días
      </Badge>
    );
  }
  return (
    <span className="text-xs font-semibold text-green-400">
      {daysWithReport}/{expectedDays} días
    </span>
  );
};

const CoverageCell = ({
  row,
  expectedDays,
  align = "end",
}: {
  row: BranchRankingRow;
  expectedDays: number;
  align?: "start" | "end";
}) => {
  const alignment = align === "end" ? "justify-end" : "justify-start";
  return (
    <div className={`flex ${alignment}`}>
      <CoverageBadge
        daysWithReport={row.daysWithReport}
        expectedDays={expectedDays}
        missing={row.missingDays > 0}
      />
    </div>
  );
};

const totalCompliancePct = (totals: BranchRankingTotals): number | null => {
  if (
    totals.expectedKg == null ||
    totals.expectedReportedKg == null ||
    totals.expectedKg <= 0
  ) {
    return null;
  }
  return (totals.expectedReportedKg / totals.expectedKg) * 100;
};

const RankingTotalsRow = ({ totals }: { totals: BranchRankingTotals }) => {
  const compliance = totalCompliancePct(totals);

  return (
    <TableRow
      data-testid="ranking-total-row"
      className="border-t-2 border-gray-600 bg-gray-900/80"
    >
      <TableCell className="sticky left-0 z-10 bg-gray-900">
        <div className="flex flex-col">
          <span className="font-semibold text-white">Total</span>
          <span className="text-xs text-gray-400">
            {totals.branchCount} sucursales
          </span>
        </div>
      </TableCell>
      <TableCell className="text-right font-semibold text-white tabular-nums">
        {formatPieces(totals.totalSlaughtered)}
      </TableCell>
      <TableCell>
        <div className="flex flex-col">
          <span className="font-semibold text-white">
            {formatMXN(totals.chickenSales)}
          </span>
          {comparableDiffers(
            totals.chickenSales,
            totals.expectedReportedMoney,
          ) && (
            <span
              className="text-xs text-gray-400"
              title="Venta registrada en los días comparables (con precio y monto registrado)."
            >
              Comp. {formatMoney(totals.expectedReportedMoney)}
            </span>
          )}
        </div>
      </TableCell>
      <TableCell className="text-right font-semibold text-white tabular-nums">
        {formatMoney(totals.expectedComparableMoney)}
      </TableCell>
      <TableCell className="text-right">
        <div className="flex flex-col items-end">
          <span
            className={`text-sm font-semibold tabular-nums ${differenceColor(
              totals.expectedMoneyDifference,
            )}`}
            title={
              totals.expectedComparableMoney != null &&
              totals.expectedReportedMoney != null
                ? `Venta comparable ${formatMoney(totals.expectedReportedMoney)} − mínimo comparable ${formatMoney(totals.expectedComparableMoney)}`
                : undefined
            }
          >
            {formatMoney(totals.expectedMoneyDifference)}
          </span>
          {totals.comparableMoneyBranches < totals.branchCount && (
            <span className="text-xs text-gray-500">
              {totals.comparableMoneyBranches} de {totals.branchCount} con
              mínimo y venta comparables
            </span>
          )}
        </div>
      </TableCell>
      <TableCell className="text-right">
        <div className="flex flex-col items-end text-right">
          <div className="flex items-center gap-2">
            <span
              className={`text-sm font-semibold tabular-nums ${complianceColor(
                totals.expectedVariancePct,
              )}`}
            >
              {compliance != null ? `${compliance.toFixed(1)}%` : "—"}
            </span>
            <span className="text-xs text-gray-400 tabular-nums">
              {formatVariance(totals.expectedVariancePct)}
            </span>
          </div>
          <span className="text-xs text-gray-400">
            {formatKgValue(totals.expectedReportedKg)} vendidos ·{" "}
            {formatKgValue(totals.expectedKg)} esperados
          </span>
        </div>
      </TableCell>
      <TableCell className="text-right font-semibold text-white tabular-nums">
        {formatQuantity(totals.mermaQuantity)} kg
      </TableCell>
      <TableCell className="text-right">
        <div className="flex justify-end">
          <CoverageBadge
            daysWithReport={totals.daysWithReport}
            expectedDays={totals.expectedDays}
            missing={totals.hasMissingDays}
          />
        </div>
      </TableCell>
    </TableRow>
  );
};

const MobileTotalsCard = ({ totals }: { totals: BranchRankingTotals }) => {
  const compliance = totalCompliancePct(totals);

  return (
    <div
      data-testid="ranking-cards-total"
      className="mb-3 rounded-xl border border-gray-600 bg-gray-900/80 p-4"
    >
      <div className="flex items-center justify-between">
        <p className="font-semibold text-white">Total</p>
        <span className="text-xs text-gray-400">
          {totals.branchCount} sucursales
        </span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
        <div>
          <p className="text-[11px] font-semibold tracking-wide text-gray-500 uppercase">
            Pollo beneficiado
          </p>
          <p className="text-white">
            {formatPieces(totals.totalSlaughtered)} pzas
          </p>
        </div>
        <div>
          <p className="text-[11px] font-semibold tracking-wide text-gray-500 uppercase">
            Venta de pollo
          </p>
          <p className="font-semibold text-white">
            {formatMXN(totals.chickenSales)}
          </p>
          {comparableDiffers(
            totals.chickenSales,
            totals.expectedReportedMoney,
          ) && (
            <p
              className="text-xs text-gray-400"
              title="Venta registrada en los días comparables (con precio y monto registrado)."
            >
              Comp. {formatMoney(totals.expectedReportedMoney)}
            </p>
          )}
        </div>
        <div>
          <p className="text-[11px] font-semibold tracking-wide text-gray-500 uppercase">
            Mín. comp.
          </p>
          <p className="text-white">
            {formatMoney(totals.expectedComparableMoney)}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-semibold tracking-wide text-gray-500 uppercase">
            Diferencia
          </p>
          <p
            className={`font-semibold ${differenceColor(totals.expectedMoneyDifference)}`}
          >
            {formatMoney(totals.expectedMoneyDifference)}
          </p>
        </div>
        <div className="col-span-2">
          <p className="mb-1 text-[11px] font-semibold tracking-wide text-gray-500 uppercase">
            Cumplimiento kg
          </p>
          <div className="flex items-center gap-2">
            <span
              className={`text-sm font-semibold tabular-nums ${complianceColor(
                totals.expectedVariancePct,
              )}`}
            >
              {compliance != null ? `${compliance.toFixed(1)}%` : "—"}
            </span>
            <span className="text-xs text-gray-400 tabular-nums">
              {formatVariance(totals.expectedVariancePct)}
            </span>
          </div>
          <p className="text-xs text-gray-400">
            {formatKgValue(totals.expectedReportedKg)} vendidos ·{" "}
            {formatKgValue(totals.expectedKg)} esperados
          </p>
        </div>
        <div>
          <p className="text-[11px] font-semibold tracking-wide text-gray-500 uppercase">
            Merma total
          </p>
          <p className="text-white">
            {formatQuantity(totals.mermaQuantity)} kg
          </p>
        </div>
        <div className="col-span-2">
          <p className="mb-1 text-[11px] font-semibold tracking-wide text-gray-500 uppercase">
            Cobertura
          </p>
          <CoverageBadge
            daysWithReport={totals.daysWithReport}
            expectedDays={totals.expectedDays}
            missing={totals.hasMissingDays}
          />
          {totals.comparableMoneyBranches < totals.branchCount && (
            <p className="mt-1 text-xs text-gray-500">
              {totals.comparableMoneyBranches} de {totals.branchCount} con
              mínimo y venta comparables
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

const legend = (
  <div className="mt-3 space-y-1 text-xs text-gray-500">
    <p>
      Venta de pollo y merma: reportes de ventas de sucursal. Cumplimiento y
      venta mínima: Entradas y ventas.
    </p>
    <p>
      Mín. comp. = kg esperados × el último precio de venta del producto de
      referencia de cada día, solo en días comparables (con precio y monto
      registrado). Comp. es la venta registrada en esos días y solo se muestra
      cuando difiere de la venta de pollo. Diferencia = venta comp. − mín.
      comp.; rojo si es negativa, verde si es cero o positiva. La tolerancia de
      0.5% por redondeo aplica al aviso de Revisar.
    </p>
    <p>
      Cumplimiento = kg vendidos / kg esperados. Esperado = (peso promedio de la
      remesa − 250 g) × pollos vendidos. El color de Cumplimiento indica la
      desviación: verde ±5%, ámbar 5–10%, rojo ≥{REVIEW_VARIANCE_THRESHOLD_PCT}
      %. Merma total incluye tripa; la Pérdida Neta del KPI la excluye.
    </p>
    <p>
      El total suma las sucursales; el cumplimiento se pondera por kilos y la
      diferencia solo incluye sucursales con mínimo y venta comparables. El
      detalle diario de venta esperada está en el detalle de cada sucursal.
    </p>
    <p>
      Revisar = desviación de {REVIEW_VARIANCE_THRESHOLD_PCT}% o más, días sin
      reporte, sin kilos esperados, sin producto o precio de referencia, venta
      sin monto registrado, venta por debajo del mínimo o ventas excluidas del
      cálculo.
    </p>
  </div>
);

export const BranchRankingTable = ({
  rows,
  expectedDays,
  onSelectBranch,
  sort,
  onSortChange,
  expectedError = false,
  onRetryExpected,
  onConfigureReference,
}: Props) => {
  const sortedRows = useMemo(() => {
    const items = [...rows];
    items.sort((a, b) => {
      const left = a[sort.key] ?? null;
      const right = b[sort.key] ?? null;
      if (left === null && right === null) return 0;
      if (left === null) return 1;
      if (right === null) return -1;
      if (left === right) return 0;
      const comparison = left > right ? 1 : -1;
      return sort.direction === "asc" ? comparison : -comparison;
    });
    return items;
  }, [rows, sort]);

  const totals = useMemo(
    () => buildRankingTotals(rows, expectedDays),
    [rows, expectedDays],
  );

  const requestSort = (key: RankingSortKey) => {
    onSortChange(
      sort.key === key
        ? { key, direction: sort.direction === "asc" ? "desc" : "asc" }
        : { key, direction: "desc" },
    );
  };

  const sortIcon = (key: RankingSortKey) =>
    sort.key === key ? (
      sort.direction === "asc" ? (
        <HiChevronUp className="inline" />
      ) : (
        <HiChevronDown className="inline" />
      )
    ) : null;

  const toggleDirection = () => {
    onSortChange({
      key: sort.key,
      direction: sort.direction === "desc" ? "asc" : "desc",
    });
  };

  return (
    <Card className="border-none bg-gray-800 shadow-xl">
      <div className="mb-3 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-lg font-semibold text-gray-200">
            Resumen de sucursales (solo pollo)
          </h3>
          <span className="text-xs text-gray-500">
            Haz clic en una sucursal para ver el detalle
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {expectedError && onRetryExpected && (
            <Button size="xs" color="failure" onClick={onRetryExpected}>
              Reintentar venta esperada
            </Button>
          )}
          {onConfigureReference && (
            <Button size="xs" color="gray" onClick={onConfigureReference}>
              <HiCog className="mr-1 h-4 w-4" />
              Producto de referencia
            </Button>
          )}
        </div>
      </div>

      <div className="mb-3 flex flex-wrap items-end gap-2 lg:hidden">
        <div>
          <label
            htmlFor="ranking-sort"
            className="mb-1 block text-[11px] font-semibold tracking-wide text-gray-500 uppercase"
          >
            Ordenar por
          </label>
          <Select
            id="ranking-sort"
            sizing="sm"
            className="w-44"
            value={sort.key}
            onChange={(event) =>
              onSortChange({
                key: event.target.value as RankingSortKey,
                direction: sort.direction,
              })
            }
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>
        <Button size="xs" color="gray" onClick={toggleDirection}>
          {sort.direction === "desc" ? "Mayor a menor" : "Menor a mayor"}
        </Button>
      </div>

      <div
        className="hidden overflow-x-auto lg:block"
        data-testid="ranking-table"
      >
        <Table hoverable className="dark min-w-[1000px]">
          <TableHead>
            <TableRow>
              <TableHeadCell className="sticky left-0 z-10 bg-gray-700">
                Sucursal
              </TableHeadCell>
              <TableHeadCell
                className="cursor-pointer text-right hover:bg-gray-700"
                onClick={() => requestSort("totalSlaughtered")}
              >
                Pollo benef. (pzas) {sortIcon("totalSlaughtered")}
              </TableHeadCell>
              <TableHeadCell
                className="cursor-pointer hover:bg-gray-700"
                onClick={() => requestSort("chickenSales")}
              >
                Venta de pollo {sortIcon("chickenSales")}
              </TableHeadCell>
              <TableHeadCell
                className="text-right"
                title="Mínimo esperado en los días comparables, con precio y monto registrado."
              >
                Mín. comp.
              </TableHeadCell>
              <TableHeadCell
                className="cursor-pointer text-right hover:bg-gray-700"
                onClick={() => requestSort("expectedMoneyDifference")}
                title="Venta comparable menos mínimo comparable. Un valor negativo significa que no se alcanzó el mínimo."
              >
                Diferencia vs mínimo {sortIcon("expectedMoneyDifference")}
              </TableHeadCell>
              <TableHeadCell
                className="cursor-pointer text-right hover:bg-gray-700"
                onClick={() => requestSort("expectedVariancePct")}
              >
                Cumplimiento kg {sortIcon("expectedVariancePct")}
              </TableHeadCell>
              <TableHeadCell
                className="cursor-pointer text-right hover:bg-gray-700"
                onClick={() => requestSort("mermaQuantity")}
              >
                Merma total (kg) {sortIcon("mermaQuantity")}
              </TableHeadCell>
              <TableHeadCell
                className="cursor-pointer text-right hover:bg-gray-700"
                onClick={() => requestSort("daysWithReport")}
              >
                Cobertura {sortIcon("daysWithReport")}
              </TableHeadCell>
            </TableRow>
          </TableHead>
          <TableBody className="divide-y divide-gray-700">
            {sortedRows.map((row) => (
              <TableRow
                key={row.branchId}
                className="group cursor-pointer border-gray-700 bg-gray-800 hover:bg-gray-700"
                onClick={() => onSelectBranch(row.branchId, row.branchName)}
                tabIndex={0}
                aria-label={`Ver detalle de ${row.branchName}`}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onSelectBranch(row.branchId, row.branchName);
                  }
                }}
              >
                <TableCell className="sticky left-0 z-10 bg-inherit">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-white">
                      {row.branchName}
                    </span>
                    <ReviewBadge row={row} />
                  </div>
                </TableCell>
                <TableCell className="text-right text-white tabular-nums">
                  {formatPieces(row.totalSlaughtered)}
                </TableCell>
                <TableCell>
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-semibold text-white">
                        {formatMXN(row.chickenSales)}
                      </span>
                      <DeltaBadge
                        value={row.chickenSalesDelta}
                        suffix="vs. anterior"
                      />
                    </div>
                    {comparableDiffers(
                      row.chickenSales,
                      row.expectedReportedMoney,
                    ) && (
                      <span
                        className="text-xs text-gray-400"
                        title="Venta registrada en los días comparables (con precio y monto registrado)."
                      >
                        Comp. {formatMoney(row.expectedReportedMoney)}
                      </span>
                    )}
                    <ShareBar share={row.chickenShare} />
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  {row.expectedComparableMoney != null ? (
                    row.expectedLoaded && row.expectedKg != null ? (
                      <CalculationTooltip {...calculationProps(row)}>
                        <span className="text-white tabular-nums">
                          {formatMoney(row.expectedComparableMoney)}
                        </span>
                      </CalculationTooltip>
                    ) : (
                      <span className="text-white tabular-nums">
                        {formatMoney(row.expectedComparableMoney)}
                      </span>
                    )
                  ) : (
                    <span className="text-sm text-gray-500">—</span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  {row.expectedMoneyDifference != null ? (
                    <span
                      className={`text-sm font-semibold tabular-nums ${differenceColor(
                        row.expectedMoneyDifference,
                      )}`}
                      title={
                        row.expectedComparableMoney != null &&
                        row.expectedReportedMoney != null
                          ? `Venta comparable ${formatMoney(row.expectedReportedMoney)} − mínimo comparable ${formatMoney(row.expectedComparableMoney)}`
                          : undefined
                      }
                    >
                      {formatMoney(row.expectedMoneyDifference)}
                    </span>
                  ) : (
                    <div className="flex flex-col items-end">
                      <span className="text-sm text-gray-500">—</span>
                      {missingMoneyLabel(row) && (
                        <span className="text-xs text-gray-500">
                          {missingMoneyLabel(row)}
                        </span>
                      )}
                    </div>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <ComplianceCell row={row} expectedError={expectedError} />
                </TableCell>
                <TableCell className="text-right text-white tabular-nums">
                  {formatQuantity(row.mermaQuantity)} kg
                </TableCell>
                <TableCell className="text-right">
                  <CoverageCell row={row} expectedDays={expectedDays} />
                </TableCell>
              </TableRow>
            ))}
            {rows.length > 0 && <RankingTotalsRow totals={totals} />}
          </TableBody>
        </Table>
        {legend}
      </div>

      <div className="lg:hidden">
        {rows.length > 0 && <MobileTotalsCard totals={totals} />}
        <div className="space-y-3" data-testid="ranking-cards">
          {sortedRows.map((row) => (
            <div
              key={row.branchId}
              role="button"
              tabIndex={0}
              aria-label={`Ver detalle de ${row.branchName}`}
              className="w-full cursor-pointer rounded-xl border border-gray-700 bg-gray-900/60 p-4 text-left transition hover:border-gray-500 focus-visible:ring-1 focus-visible:ring-blue-400 focus-visible:outline-none"
              onClick={() => onSelectBranch(row.branchId, row.branchName)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onSelectBranch(row.branchId, row.branchName);
                }
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-white">
                    {row.branchName}
                  </span>
                  <ReviewBadge row={row} />
                </div>
                <HiChevronRight className="h-5 w-5 flex-shrink-0 text-gray-500" />
              </div>

              <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
                <div>
                  <p className="text-[11px] font-semibold tracking-wide text-gray-500 uppercase">
                    Pollo beneficiado
                  </p>
                  <p className="text-white">
                    {formatPieces(row.totalSlaughtered)} pzas
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold tracking-wide text-gray-500 uppercase">
                    Venta de pollo
                  </p>
                  <p className="font-semibold text-white">
                    {formatMXN(row.chickenSales)}
                  </p>
                  <DeltaBadge
                    value={row.chickenSalesDelta}
                    suffix="vs. anterior"
                    className="mt-1"
                  />
                  <ShareBar share={row.chickenShare} className="mt-1" />
                </div>
                {row.expectedLoaded && row.expectedKg != null && (
                  <div className="col-span-2">
                    <p className="mb-1 text-[11px] font-semibold tracking-wide text-gray-500 uppercase">
                      Venta mínima vs registrada
                    </p>
                    {row.expectedComparableMoney != null &&
                    row.expectedReportedMoney != null ? (
                      <>
                        <CalculationTooltip {...calculationProps(row)}>
                          <span className="flex flex-wrap items-baseline gap-3 text-white">
                            <span>
                              Mín. comp.{" "}
                              {formatMXN(row.expectedComparableMoney)}
                            </span>
                            {comparableDiffers(
                              row.chickenSales,
                              row.expectedReportedMoney,
                            ) && (
                              <span>
                                Comp. {formatMXN(row.expectedReportedMoney)}
                              </span>
                            )}
                          </span>
                        </CalculationTooltip>
                        {row.expectedTotalReportedMoney != null &&
                          row.expectedTotalReportedMoney !==
                            row.expectedReportedMoney && (
                            <p className="text-xs text-gray-400">
                              Total registrado{" "}
                              {formatMXN(row.expectedTotalReportedMoney)}
                            </p>
                          )}
                        <p
                          className={`text-xs ${differenceColor(
                            row.expectedMoneyDifference,
                          )}`}
                        >
                          Diferencia {formatMoney(row.expectedMoneyDifference)}
                        </p>
                      </>
                    ) : (
                      <p className="text-xs text-gray-500">
                        {missingMoneyLabel(row)}
                      </p>
                    )}
                  </div>
                )}
                <div className="col-span-2">
                  <p className="mb-1 text-[11px] font-semibold tracking-wide text-gray-500 uppercase">
                    Cumplimiento kg
                  </p>
                  <ComplianceCell
                    row={row}
                    align="start"
                    expectedError={expectedError}
                  />
                </div>
                <div>
                  <p className="text-[11px] font-semibold tracking-wide text-gray-500 uppercase">
                    Merma total
                  </p>
                  <p className="text-white">
                    {formatQuantity(row.mermaQuantity)} kg
                  </p>
                </div>
                <div className="col-span-2">
                  <p className="mb-1 text-[11px] font-semibold tracking-wide text-gray-500 uppercase">
                    Cobertura
                  </p>
                  <CoverageCell
                    row={row}
                    expectedDays={expectedDays}
                    align="start"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
        {legend}
      </div>
    </Card>
  );
};
