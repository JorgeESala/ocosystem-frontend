import { formatHumanDate } from "@/utils/date.utils";
import { formatMXN } from "@/utils/moneyNumbers";
import type { ReceivedMoneyReport } from "../types";

interface Props {
  report: ReceivedMoneyReport | undefined;
}

const receiptCountLabel = (count: number) =>
  `${count} ${count === 1 ? "recepción" : "recepciones"}`;

export default function ReceivedMoneyRangeDifferences({ report }: Props) {
  if (!report?.rangeDifferences) return null;
  const summary = report.rangeDifferences;

  return (
    <section
      className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4"
      aria-label="Diferencias de las recepciones del rango"
      data-testid="range-differences-summary"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="text-sm font-semibold text-white">
          Diferencias de las recepciones del rango
        </h2>
        <p className="text-[11px] text-slate-400">
          Recepciones confirmadas recibidas del {formatHumanDate(report.from)}{" "}
          al {formatHumanDate(report.to)}
        </p>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-rose-500/25 bg-rose-950/15 p-3">
          <p className="text-[10px] font-semibold tracking-wider text-rose-200 uppercase">
            Faltó
          </p>
          <p className="mt-1 font-mono text-lg font-semibold text-rose-300">
            {formatMXN(summary.shortageTotal)}
          </p>
          <p className="text-[11px] text-slate-400">
            {receiptCountLabel(summary.shortageCount)}
          </p>
        </div>
        <div className="rounded-xl border border-amber-500/25 bg-amber-950/15 p-3">
          <p className="text-[10px] font-semibold tracking-wider text-amber-200 uppercase">
            Sobró
          </p>
          <p className="mt-1 font-mono text-lg font-semibold text-amber-300">
            {formatMXN(summary.surplusTotal)}
          </p>
          <p className="text-[11px] text-slate-400">
            {receiptCountLabel(summary.surplusCount)}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-500/25 bg-emerald-950/15 p-3">
          <p className="text-[10px] font-semibold tracking-wider text-emerald-200 uppercase">
            Sin diferencia
          </p>
          <p className="mt-1 text-lg font-semibold text-emerald-300">
            {receiptCountLabel(summary.balancedCount)}
          </p>
          <p className="text-[11px] text-slate-400">
            Hasta $1.00 de diferencia
          </p>
        </div>
      </div>

      <p className="mt-3 text-[11px] text-slate-400">
        Incluye todas las recepciones confirmadas del rango, aunque Sin pollo
        esté activado. Cada recepción se compara contra el esperado de su
        periodo; los faltantes y sobrantes se muestran por separado y no se
        acumulan para la siguiente recepción ni se suman a Pendientes.
      </p>
    </section>
  );
}
