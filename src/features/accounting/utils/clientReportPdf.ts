import type { ClientMonthlyReportPdfInput } from "@/features/accounting/api/client-summary.api";
import { formatHumanDate } from "@/utils/date.utils";
import { formatMXN } from "@/utils/moneyNumbers";
import { statementRowLabel } from "./openAccounts";
import { downloadHtml, escapeHtml, toFileName } from "./reportHtml";

const printButton = `<p><button onclick="window.print()">Imprimir / Guardar PDF</button></p>
    <script>window.onload=()=>window.print()</script>`;

export const buildMonthlyHtml = (
  input: Omit<ClientMonthlyReportPdfInput, "monthKey"> & {
    monthKey?: string;
  },
  generatedAt: string,
): string => {
  const isBranch = input.debtorLabel === "sucursal";
  const title = isBranch
    ? `Reporte de la sucursal · ${input.debtorName}`
    : `Reporte · ${input.debtorName}`;
  const body = input.movements
    .map(
      (m) => `<tr>
        <td>${escapeHtml(formatHumanDate(m.movementDate, "short"))}</td>
        <td>${escapeHtml(m.creditorName)}</td>
        <td>${escapeHtml(statementRowLabel(m.movementType))}</td>
        <td style="text-align:right">${escapeHtml(formatMXN(m.amount))}</td>
        <td style="text-align:right"><strong>${m.balanceAfter != null ? escapeHtml(formatMXN(m.balanceAfter)) : "—"}</strong></td>
        <td>${escapeHtml(m.folio ?? "")}</td>
      </tr>`,
    )
    .join("");
  const unappliedTotal = input.payments.reduce(
    (sum, payment) => sum + payment.remainingAmount,
    0,
  );
  const paymentsBody = input.payments
    .map(
      (payment) => `<tr>
        <td>${escapeHtml(formatHumanDate(payment.paymentDate, "short"))}</td>
        <td>${escapeHtml(payment.creditorName)}</td>
        <td>${escapeHtml(payment.paymentMethod)}</td>
        <td style="text-align:right">${escapeHtml(formatMXN(payment.amount))}</td>
        <td style="text-align:right">${escapeHtml(formatMXN(payment.appliedAmount))}</td>
        <td style="text-align:right"><strong>${escapeHtml(formatMXN(payment.remainingAmount))}</strong></td>
        <td>${escapeHtml(payment.folio ?? "")}</td>
      </tr>`,
    )
    .join("");

  return `<!doctype html><html lang="es"><head><meta charset="utf-8" />
    <title>${escapeHtml(title)}</title>
    <style>
      body{font-family:Arial,sans-serif;color:#111;padding:24px}
      h1{font-size:20px;margin:0 0 4px} p.sub{color:#555;font-size:12px;margin:0 0 16px}
      .cards{display:flex;gap:12px;margin:0 0 16px} .card{border:1px solid #ccc;padding:8px 12px;flex:1}
      .card p{margin:0;font-size:11px;color:#555} .card strong{font-size:16px}
      table{width:100%;border-collapse:collapse;font-size:12px}
      th,td{border:1px solid #ccc;padding:6px 8px} th{background:#f3f4f6;text-align:left}
      @media print{button{display:none}}
    </style></head><body>
    <h1>${escapeHtml(title)}</h1>
    <p class="sub">Del ${escapeHtml(formatHumanDate(input.from, "short"))} al ${escapeHtml(formatHumanDate(input.to, "short"))} · Generado ${escapeHtml(generatedAt)}</p>
    <div class="cards">
      <div class="card"><p>Saldo inicial</p><strong>${escapeHtml(formatMXN(input.openingBalance))}</strong></div>
      <div class="card"><p>Cargos</p><strong>${escapeHtml(formatMXN(input.totalCharges))}</strong></div>
      <div class="card"><p>Pagos</p><strong>${escapeHtml(formatMXN(input.totalPayments))}</strong></div>
      <div class="card"><p>Saldo final</p><strong>${escapeHtml(formatMXN(input.closingBalance))}</strong></div>
      <div class="card"><p>Saldo a favor</p><strong>${escapeHtml(formatMXN(unappliedTotal))}</strong></div>
    </div>
    <table><thead><tr>
      <th>Fecha</th><th>CEDIS</th><th>Movimiento</th><th>Monto</th><th>Saldo</th><th>Folio</th>
    </tr></thead><tbody>${body}</tbody></table>
    ${
      input.payments.length > 0
        ? `<h2>Pagos sin aplicar · Saldo a favor</h2>
    <p class="sub">Estos pagos aún no reducen el saldo ${isBranch ? "de la sucursal" : "del cliente"}.</p>
    <table><thead><tr>
      <th>Fecha</th><th>CEDIS</th><th>Forma de pago</th><th>Pago</th><th>Aplicado</th><th>Saldo a favor</th><th>Folio</th>
    </tr></thead><tbody>${paymentsBody}</tbody></table>`
        : ""
    }
    ${printButton}
    </body></html>`;
};

export const exportClientMonthlyPdf = (input: ClientMonthlyReportPdfInput) => {
  downloadHtml(
    buildMonthlyHtml(input, new Date().toLocaleString("es-MX")),
    `${toFileName(`reporte-${input.debtorName}-${input.from}-al-${input.to}`)}.pdf`,
  );
};
