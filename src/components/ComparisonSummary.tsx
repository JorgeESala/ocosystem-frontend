import type { SeriesComparison } from "@/utils/comparisonSeriesSummary";

const variationLabel = (item: SeriesComparison): string => {
  if (item.previous === 0 && item.current > 0) return "Nuevo";
  if (item.variationPct == null) return "—";
  if (item.variationPct === 0) return "0.0%";
  const sign = item.variationPct > 0 ? "+" : "";
  return `${sign}${item.variationPct.toFixed(1)}%`;
};

const variationClass = (item: SeriesComparison): string => {
  if (item.variationPct == null) {
    return item.current > 0 ? "text-emerald-600" : "text-gray-500";
  }
  if (item.variationPct > 0) return "text-emerald-600";
  if (item.variationPct < 0) return "text-red-600";
  return "text-gray-600";
};

export default function ComparisonSummary({
  items,
}: {
  items: SeriesComparison[];
}) {
  if (items.length === 0) return null;

  return (
    <section
      data-testid="comparison-summary"
      className="mb-4 rounded-lg bg-white p-4 text-gray-800"
    >
      <div className="mb-3">
        <h2 className="text-sm font-semibold">Comparación de periodos</h2>
        <p className="text-xs text-gray-500">
          Diferencia contra el mismo periodo del año anterior
        </p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((item) => (
          <div
            key={item.group}
            className="flex items-center justify-between gap-3 rounded border border-gray-200 px-3 py-2"
          >
            <div className="min-w-0">
              <div className="truncate text-sm font-medium">{item.group}</div>
              <div className="text-xs text-gray-500">
                {item.current.toLocaleString("en-US")} actual ·{" "}
                {item.previous.toLocaleString("en-US")} anterior
              </div>
            </div>
            <span
              className={`shrink-0 text-sm font-semibold ${variationClass(item)}`}
            >
              {variationLabel(item)}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
