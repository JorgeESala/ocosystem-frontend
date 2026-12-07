export interface InventoryHelpStep {
  id: string;
  title: string;
  description: string;
}

export interface InventoryHelpMetric {
  id: string;
  title: string;
  description: string;
  details: string[];
}

export interface InventoryHelpSection {
  id: string;
  title: string;
  content: string;
}

export interface InventoryHelpFaqItem {
  q: string;
  a: string;
}

export const INVENTORY_HELP_INTRO =
  "Existencias te ayuda a saber cuánto huevo debería haber en cada sucursal y a compararlo con lo que realmente se contó. El conteo físico es la base: lo que registras se convierte en el punto de partida para el siguiente periodo.";

export const INVENTORY_HELP_STEPS: InventoryHelpStep[] = [
  {
    id: "sucursal-fecha",
    title: "Elige la sucursal y la fecha",
    description:
      "Puedes revisar una o varias sucursales y el rango de días que quieras consultar.",
  },
  {
    id: "conteo",
    title: "Registra el conteo físico",
    description:
      "Captura cajas, casilleros y piezas. El total se muestra en casilleros y en piezas.",
  },
  {
    id: "diferencia",
    title: "Revisa la diferencia",
    description:
      "Si hay un conteo anterior, el sistema calcula el estimado y muestra la diferencia.",
  },
  {
    id: "correccion",
    title: "Corrige si hace falta",
    description:
      "Puedes editar un conteo; cada corrección queda registrada en el historial.",
  },
];

export const INVENTORY_HELP_METRICS: InventoryHelpMetric[] = [
  {
    id: "conteo",
    title: "Conteo físico",
    description: "Lo que realmente hay en la sucursal al momento de contar.",
    details: [
      "Se captura en cajas, casilleros y piezas.",
      "1 caja = 360 piezas; 1 casillero = 30 piezas.",
      "El conteo guardado se convierte en la nueva base.",
    ],
  },
  {
    id: "estimado",
    title: "Estimado actual",
    description:
      "El huevo que debería haber según el último conteo y los movimientos del periodo.",
    details: [
      "Último conteo + recepciones − ventas − merma.",
      "Si no hay conteo previo, no se puede calcular todavía.",
      "Si faltan reportes de ventas, se marca como datos incompletos.",
    ],
  },
  {
    id: "diferencia",
    title: "Diferencia",
    description: "La distancia entre lo contado y el estimado.",
    details: [
      "Una diferencia positiva significa que hay más huevo del esperado.",
      "Una diferencia negativa significa que falta huevo.",
      "Si supera el umbral de advertencia o crítico, se genera una alerta.",
    ],
  },
  {
    id: "dias",
    title: "Días sin conteo",
    description:
      "Cuánto tiempo ha pasado desde el último conteo de la sucursal.",
    details: [
      "Si supera los días configurados, se genera una alerta de conteo pendiente.",
      "El valor por defecto es 7 días.",
      "Contar con frecuencia mantiene el estimado confiable.",
    ],
  },
  {
    id: "compras",
    title: "Compras no registradas",
    description:
      "Compras de huevo del periodo que no quedaron capturadas en Recepción.",
    details: [
      "Se suman al conteo anterior para calcular la diferencia.",
      "Úsalas solo cuando la compra existió pero no se registró.",
      "Si no hay compras registradas, el sistema avisa que la diferencia puede no ser concluyente.",
    ],
  },
];

export const INVENTORY_HELP_SECTIONS: InventoryHelpSection[] = [
  {
    id: "conteo-manda",
    title: "El conteo manda",
    content:
      "Al guardar un conteo, ese número se convierte en la nueva base. La diferencia se calcula contra el conteo anterior y los movimientos entre ambos.",
  },
  {
    id: "formula",
    title: "Cómo se calcula el estimado",
    content:
      "Último conteo + recepciones registradas − ventas − merma. El resultado es lo que debería haber antes de contar.",
  },
  {
    id: "alertas",
    title: "Cuándo se genera una alerta",
    content:
      "Hay alerta cuando la diferencia supera el umbral de advertencia o crítico, cuando la sucursal lleva demasiados días sin contar, o cuando hay una diferencia grande sin compras registradas.",
  },
  {
    id: "unidades",
    title: "Unidades",
    content:
      "1 caja = 12 casilleros = 360 piezas. 1 casillero = 30 piezas. 1 pieza = 1 huevo.",
  },
  {
    id: "datos-incompletos",
    title: "Datos incompletos",
    content:
      "Si faltan reportes de ventas en el periodo, la diferencia se marca como datos incompletos y no se toma como concluyente.",
  },
  {
    id: "acceso",
    title: "Quién puede usarlo",
    content:
      "Cualquier usuario con acceso a Sucursales puede consultar y registrar conteos. Solo los administradores pueden cambiar los umbrales y los días de alerta.",
  },
];

export const INVENTORY_HELP_FAQ: InventoryHelpFaqItem[] = [
  {
    q: "¿Cada cuándo debo contar?",
    a: "Puedes contar diario, semanal o cuando lo necesites. Para evitar la alerta de conteo pendiente, hazlo al menos cada 7 días o antes si la sucursal tiene mucho movimiento.",
  },
  {
    q: "¿Qué pasa si me equivoco?",
    a: "Edita el conteo desde el historial. La corrección queda registrada y el estimado se recalcula.",
  },
  {
    q: "¿Por qué no aparece el estimado?",
    a: "Porque todavía no hay un conteo anterior. El primero sirve como base y la diferencia se calcula a partir del siguiente.",
  },
  {
    q: "¿Por qué la diferencia es tan grande?",
    a: "Revisa si faltan recepciones, ventas o merma; también si hubo un error al capturar cajas, casilleros o piezas. Si la sucursal no registra compras, usa Compras no registradas.",
  },
  {
    q: "¿Qué significa 'Sin compras registradas'?",
    a: "Que hubo ventas en el periodo pero no hay recepciones capturadas. La diferencia puede existir, pero el sistema avisa que falta esa información.",
  },
  {
    q: "¿Puedo borrar un conteo?",
    a: "No. Los conteos se corrigen y cada cambio queda en el historial para poder auditar qué pasó.",
  },
  {
    q: "¿Los conteos son por sucursal?",
    a: "Sí. Cada sucursal tiene su propio conteo, historial y estimado.",
  },
];
