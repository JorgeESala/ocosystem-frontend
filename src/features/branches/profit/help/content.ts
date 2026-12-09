export interface ProfitHelpMetric {
  id: string;
  title: string;
  description: string;
  details: string[];
}

export interface ProfitHelpFaqItem {
  q: string;
  a: string;
}

export const PROFIT_INTRO =
  "Ganancias calcula la utilidad de cada sucursal a partir de las ventas de remesa, el costo prorrateado del pollo y los gastos registrados en el periodo. La conciliación de efectivo, los depósitos y los días pendientes se revisan en Conciliación de efectivo.";

export const PROFIT_METRICS: ProfitHelpMetric[] = [
  {
    id: "ventas",
    title: "Ventas",
    description: "Total de las ventas de remesa de las sucursales del periodo.",
    details: [
      "Si una venta no trae monto, se estima con los kilos y el precio por kilo de la remesa.",
    ],
  },
  {
    id: "gastos",
    title: "Gastos",
    description: "Suma de los gastos registrados por las sucursales del periodo.",
    details: [
      "La auditoría de gastos permite verlos por categoría, sucursal o movimiento.",
    ],
  },
  {
    id: "costo-pollo",
    title: "Costo de pollo",
    description:
      "Costo prorrateado: los kilos vendidos por el precio por kilo de la remesa.",
    details: [
      "Solo se carga a la utilidad la parte de la remesa que se vendió en el rango.",
    ],
  },
  {
    id: "utilidad",
    title: "Utilidad Neta",
    description: "Ventas menos costo de pollo y menos gastos del periodo.",
    details: [
      "Puede ser negativa si los gastos superan la venta.",
      "El margen y las razones comparan contra las ventas del periodo.",
    ],
  },
  {
    id: "conciliacion",
    title: "Conciliación pendiente",
    description:
      "Dinero esperado de días sin recepción más diferencias acumuladas de recepciones anteriores.",
    details: [
      "Se calcula con ventas POS menos gastos, sin Merma ni Matados.",
      "El detalle por fecha y el registro de efectivo o depósito están en Conciliación de efectivo.",
    ],
  },
];

export const PROFIT_FAQ: ProfitHelpFaqItem[] = [
  {
    q: "¿Por qué la utilidad no coincide con la caja del día?",
    a: "La utilidad es un cálculo del periodo (ventas, costo prorrateado y gastos) y no incluye movimientos de caja como retiros, aportaciones o préstamos. Para eso existe Caja general.",
  },
  {
    q: "¿Por qué aparece 'sin comparativo' en una sucursal?",
    a: "No hubo ventas o datos en el periodo anterior; el cambio no se puede calcular.",
  },
  {
    q: "¿Por qué una sucursal no aparece en el selector?",
    a: "Está excluida en Desempeño → Sucursales excluidas. Ganancias la ignora igual que Reportes.",
  },
  {
    q: "¿Dónde veo el efectivo que todavía no llega a la oficina?",
    a: "En Conciliación de efectivo. Ahí se muestran los días sin recepción, el monto esperado de cada día y el saldo acumulado por diferencias anteriores.",
  },
];
