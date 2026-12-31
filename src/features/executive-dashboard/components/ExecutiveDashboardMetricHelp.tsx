import { InfoTip } from "@/components/InfoTip";

export interface ExecutiveDashboardMetricHelpData {
  title: string;
  meaning: string;
  source: string;
  calculation?: string;
  note?: string;
}

// The page and tooltip renderer share this content catalogue.
// eslint-disable-next-line react-refresh/only-export-components
export const EXECUTIVE_DASHBOARD_HELP = {
  period: {
    title: "Periodo y comparación",
    meaning: "El selector define las fechas incluidas en los indicadores.",
    source: "Los reportes de Sucursales y CEDIS consultan el mismo rango.",
    calculation:
      "El comparativo usa el intervalo inmediatamente anterior con la misma cantidad de días.",
    note: "El rango anterior no necesariamente corresponde al mismo mes del año pasado.",
  },
  sales: {
    title: "Ventas",
    meaning: "Importe vendido durante las fechas seleccionadas.",
    source:
      "Resumen del tablero POS para Sucursales y ventas netas del estado de resultados para Pollo vivo y Huevo.",
    calculation:
      "El total suma las unidades con ventas disponibles. La variación compara el periodo con el intervalo anterior de igual duración: (actual − anterior) ÷ valor absoluto del anterior.",
    note: "Los datos faltantes no se cuentan como cero; el total puede ser parcial. Las ventas entre unidades no se eliminan.",
  },
  profit: {
    title: "Utilidad registrada",
    meaning: "Resultado reportado para cada unidad durante el periodo.",
    source:
      "Utilidad neta del estado de resultados en Pollo vivo y Huevo; utilidad de pollo del resumen POS en Sucursales.",
    calculation:
      "El total suma los importes disponibles. El margen divide la utilidad entre las ventas que sirven de base.",
    note: "En Sucursales solo incluye pollo, no otros productos POS. Las ventas entre unidades no se eliminan y el total puede ser parcial.",
  },
  cashBalance: {
    title: "Efectivo en cajas",
    meaning: "Saldo vigente registrado en caja al momento de consultar.",
    source: "Saldos de caja de las sucursales y cuenta de caja de cada CEDIS.",
    calculation:
      "Se suman los saldos disponibles; en Sucursales se agregan las cajas de sus sucursales activas.",
    note: "Es un saldo actual, no el movimiento neto del periodo. Si falta un saldo, no se interpreta como cero.",
  },
  cashFlow: {
    title: "Flujo neto de caja",
    meaning:
      "Entradas menos salidas de efectivo dentro del periodo seleccionado.",
    source:
      "Flujo global de caja de Sucursales y apartado de efectivo del estado de resultados para Pollo vivo y Huevo.",
    calculation: "Se suman los flujos netos disponibles de las unidades.",
    note: "No es el saldo actual de caja. La información faltante no se trata como cero.",
  },
  receivable: {
    title: "Cartera por cobrar",
    meaning:
      "Saldo registrado por cobrar en los centros de distribución de Pollo vivo y Huevo.",
    source:
      "Resumen financiero de CEDIS/Huevo, en el campo de cuentas por cobrar.",
    calculation:
      "El consolidado suma las unidades de producto con información disponible.",
    note: "Las remesas pendientes de Sucursales se muestran por separado y no se mezclan con esta cartera.",
  },
  pendingReceipt: {
    title: "Remesas pendientes de recibir",
    meaning:
      "Importe de remesas de Sucursales pendiente de recibirse, según el resumen financiero.",
    source:
      "Resumen financiero por sucursal, campo de importe pendiente de recibir.",
    calculation:
      "Se suman los importes disponibles para las sucursales del periodo.",
    note: "Solo corresponde a Sucursales; no es la cartera por cobrar de los CEDIS. Los datos faltantes pueden dejar el total parcial.",
  },
  payable: {
    title: "Por pagar",
    meaning: "Saldo de obligaciones registrado con proveedores.",
    source:
      "Campo de deuda en los resúmenes financieros de sucursales y centros de distribución.",
    calculation:
      "El total suma los saldos disponibles de las unidades visibles.",
    note: "El saldo no confirma por sí solo que una cuenta esté vencida. La antigüedad mayor a 30 días se informa aparte y tampoco confirma el vencimiento contractual.",
  },
  share: {
    title: "Participación en ventas",
    meaning: "Qué parte de las ventas disponibles corresponde a esta unidad.",
    source:
      "Ventas por unidad y total de ventas disponibles del mismo periodo.",
    calculation: "Ventas de la unidad ÷ total disponible × 100.",
    note: "Si falta información de otra unidad, el porcentaje usa solo las ventas disponibles. Si el total es cero o falta el dato de la unidad, no se muestra.",
  },
  margin: {
    title: "Margen",
    meaning:
      "Utilidad registrada como proporción de las ventas que le sirven de base.",
    source:
      "Utilidad y ventas del periodo; en Sucursales se usa la utilidad y las ventas de pollo.",
    calculation: "Utilidad ÷ ventas base × 100.",
    note: "No se calcula si falta algún valor o si las ventas base son cero.",
  },
  financeTable: {
    title: "Tabla financiera",
    meaning: "Compara los importes reportados por unidad durante el periodo.",
    source:
      "Sucursales: tablero POS. Pollo vivo y Huevo: estado de resultados. Caja: saldos de cuentas de efectivo. Cuentas: resúmenes financieros.",
    calculation:
      "Participación = ventas de la unidad ÷ ventas disponibles. Margen = utilidad ÷ ventas base; para Sucursales se usan ventas de pollo. En Sucursales, gastos = ventas de pollo − costo de pollo − utilidad de pollo.",
    note: "Costo, gastos y utilidad de Sucursales solo incluyen pollo, no otros productos POS. Los totales excluyen datos faltantes y pueden ser parciales. Cartera CEDIS y remesas de Sucursales se mantienen separadas; el estado avisa si faltan datos.",
  },
  inventoryValue: {
    title: "Valor de inventario",
    meaning: "Valor monetario asignado al inventario disponible de la unidad.",
    source:
      "Campo de valor de inventario del resumen financiero de Sucursales o CEDIS.",
    calculation:
      "Se suman los valores reportados para las sucursales o centros de distribución de la unidad.",
    note: "Puede no coincidir con la cantidad física disponible; si el resumen no está disponible, se muestra como dato faltante.",
  },
  coverage: {
    title: "Cobertura de reportes",
    meaning:
      "En Sucursales, porcentaje de días del periodo con reporte POS para las sucursales activas.",
    source: "Días con reporte POS recibidos en el tablero de Sucursales.",
    calculation:
      "Suma los días reportados por sucursal, con tope al periodo, y los divide entre sucursales activas × días esperados.",
    note: "No es el porcentaje de sucursales que reportaron. En CEDIS se enumeran las fuentes disponibles; un día sin reporte no equivale a venta cero.",
  },
  health: {
    title: "Estado de la información",
    meaning: "Resume si los datos de la unidad están disponibles y completos.",
    source:
      "Disponibilidad de ventas, caja, resúmenes financieros, inventario, antigüedad de cuentas y tendencias.",
    calculation:
      "Cargando indica que la consulta sigue en curso; con información indica que las consultas esperadas están disponibles; parcial señala faltantes o reportes incompletos; error o sin datos indica que no se pudo cargar o no hay información para mostrar.",
    note: "Un problema en una unidad no oculta los resultados de las demás. El detalle de cobertura indica qué información falta.",
  },
  alerts: {
    title: "Alertas abiertas",
    meaning:
      "Cantidad de excepciones detectadas con la información disponible del periodo.",
    source:
      "Reportes POS, conciliación de caja, antigüedad de cuentas por pagar, variación de cartera y flujo neto.",
    calculation:
      "Se cuenta cada alerta generada por reporte faltante, diferencia de caja, saldo con antigüedad mayor a 30 días, aumento de cartera o flujo neto negativo.",
    note: "Cero alertas no confirma que no existan problemas si alguna fuente está incompleta o no disponible.",
  },
  trend: {
    title: "Tendencia comparativa de ventas",
    meaning: "Ventas semanales por unidad, expresadas en pesos mexicanos.",
    source:
      "Ventas diarias del tablero POS de Sucursales y reportes semanales de Pollo vivo y Huevo.",
    calculation:
      "Las ventas diarias de Sucursales se agrupan por semana; los otros CEDIS aportan su total semanal.",
    note: "Las semanas sin información quedan vacías, no se interpretan como ventas cero.",
  },
  cashBridge: {
    title: "Puente de ventas a efectivo",
    meaning:
      "Muestra cómo las ventas de contado, las ventas a crédito y los cobros se relacionan con el efectivo recibido y la cartera.",
    source:
      "Puente de efectivo del estado de resultados de Pollo vivo y Huevo.",
    calculation:
      "Efectivo entrado = ventas de contado + cobros. Variación de cartera = ventas a crédito − cobros.",
    note: "Solo está disponible para las unidades que entregan este puente; su ausencia no significa que los importes sean cero.",
  },
  cashSales: {
    title: "Ventas de contado",
    meaning: "Ventas del periodo cobradas de contado.",
    source: "Puente de efectivo del estado de resultados de CEDIS.",
    note: "Corresponde al periodo seleccionado.",
  },
  creditSales: {
    title: "Ventas a crédito",
    meaning: "Ventas del periodo que generaron un saldo por cobrar.",
    source: "Puente de efectivo del estado de resultados de CEDIS.",
    note: "Corresponde al periodo seleccionado; no representa el saldo total de cartera.",
  },
  collections: {
    title: "Cobros",
    meaning: "Pagos recibidos de clientes durante el periodo.",
    source: "Puente de efectivo del estado de resultados de CEDIS.",
    note: "Los cobros pueden corresponder a ventas a crédito de periodos anteriores.",
  },
  cashReceived: {
    title: "Efectivo entrado",
    meaning: "Dinero que entró por ventas de contado y cobros recibidos.",
    source: "Puente de efectivo del estado de resultados de CEDIS.",
    calculation: "Ventas de contado + cobros.",
  },
  receivableChange: {
    title: "Variación de cartera",
    meaning:
      "Cambio generado por ventas a crédito y cobros dentro del periodo.",
    source: "Puente de efectivo del estado de resultados de CEDIS.",
    calculation:
      "Ventas a crédito − cobros. Un valor positivo indica aumento de cartera.",
  },
  cashReconciliation: {
    title: "Cuadre contra caja",
    meaning:
      "Diferencia que reporta la conciliación del puente contra la caja.",
    source: "Dato de conciliación incluido en el puente de efectivo.",
    calculation:
      "Se muestra el importe informado; una diferencia distinta de cero genera una alerta.",
    note: "Solo aparece cuando el cuadre está disponible. Si no aparece, no se interpreta como diferencia cero.",
  },
  liquidity: {
    title: "Liquidez y cartera",
    meaning:
      "Reúne el saldo actual de caja, el importe por cobrar o por recibir y las cuentas por pagar de cada unidad.",
    source:
      "Saldos de caja y resúmenes financieros de sucursales y centros de distribución.",
    calculation:
      "Los importes se muestran por unidad; Sucursales presenta remesas pendientes y los CEDIS su cartera por cobrar.",
    note: "El saldo de caja es actual, mientras que los otros importes dependen del resumen del periodo. No son medidas intercambiables.",
  },
  agedPayables: {
    title: "Antigüedad mayor a 30 días",
    meaning:
      "Saldo de cuentas por pagar registrado con más de 30 días de antigüedad.",
    source: "Consulta de antigüedad de cuentas por pagar.",
    calculation:
      "Suma los saldos de los rangos de 31–60, 61–90 y más de 90 días.",
    note: "La antigüedad no confirma el vencimiento contractual de la cuenta.",
  },
  branchesMerma: {
    title: "Merma registrada",
    meaning:
      "Cantidad registrada como merma en el resumen de Sucursales para el periodo.",
    source: "Resumen del tablero POS de Sucursales.",
    note: "Es una cantidad, no un importe en pesos. Si falta el reporte, el indicador no está disponible.",
  },
  chickenInventory: {
    title: "Aves disponibles",
    meaning:
      "Cantidad de aves que queda disponible en los lotes de Pollo vivo.",
    source: "Cantidad restante de los lotes actuales de Pollo vivo.",
    calculation: "Suma las cantidades restantes reportadas por lote.",
    note: "Es una existencia actual, no una venta ni una cantidad limitada al periodo seleccionado.",
  },
  eggInventory: {
    title: "Inventario de huevo",
    meaning: "Cantidad de piezas de huevo disponibles en los lotes actuales.",
    source: "Piezas restantes de los lotes de Huevo.",
    calculation: "Suma las piezas restantes reportadas por lote.",
    note: "Es una existencia actual, no una cantidad limitada al periodo seleccionado; la pantalla también la presenta en cajas y casilleros.",
  },
  operationalOverview: {
    title: "Indicadores operativos propios",
    meaning:
      "Muestra una medida específica de cada unidad sin comparar productos distintos.",
    source:
      "Sucursales: merma del resumen POS. Pollo vivo y Huevo: cantidades restantes en sus lotes actuales.",
    calculation:
      "Se muestra el total informado por cada fuente: merma de Sucursales y cantidades restantes de lotes de CEDIS.",
    note: "La merma es una cantidad reportada; el inventario es existencia actual y no se limita al periodo seleccionado.",
  },
  availableUnits: {
    title: "Unidades con ventas disponibles",
    meaning:
      "Cantidad de unidades activas que tienen un importe de ventas cargado para el periodo.",
    source: "Dato de ventas de cada unidad en el panorama ejecutivo.",
    calculation: "Cuenta las unidades cuyo valor de ventas está disponible.",
    note: "No confirma que todas las demás métricas de esas unidades estén completas.",
  },
} satisfies Record<string, ExecutiveDashboardMetricHelpData>;

interface Props {
  help: ExecutiveDashboardMetricHelpData;
  align?: "left" | "center" | "right";
}

export function ExecutiveDashboardMetricHelp({
  help,
  align = "center",
}: Props) {
  return (
    <InfoTip title={`¿Qué significa ${help.title}?`} align={align}>
      <span className="block">
        <strong className="font-semibold text-slate-100">
          Qué representa:
        </strong>{" "}
        {help.meaning}
      </span>
      <span className="block">
        <strong className="font-semibold text-slate-100">Fuente:</strong>{" "}
        {help.source}
      </span>
      {help.calculation && (
        <span className="block">
          <strong className="font-semibold text-slate-100">Cálculo:</strong>{" "}
          {help.calculation}
        </span>
      )}
      {help.note && (
        <span className="block">
          <strong className="font-semibold text-slate-100">Nota:</strong>{" "}
          {help.note}
        </span>
      )}
    </InfoTip>
  );
}
