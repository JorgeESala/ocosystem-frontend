export interface HelpMetric {
  id: string;
  title: string;
  description: string;
  details: string[];
}

export interface HelpSection {
  id: string;
  title: string;
  content: string;
}

export interface HelpFaqItem {
  q: string;
  a: string;
}

export const REPORTS_INTRO =
  "Este reporte trabaja de lo general a lo particular: primero el consolidado de todas las sucursales, luego el resumen por sucursal, después el detalle de una sucursal y al final la información por producto.";

export const REPORTS_METRICS: HelpMetric[] = [
  {
    id: "venta-real",
    title: "Venta Real",
    description:
      "Suma de las ventas al público del periodo. No incluye Merma ni Matados.",
    details: [
      "Las cancelaciones se restan del total.",
      "Incluye los complementos que se venden junto con el pollo.",
    ],
  },
  {
    id: "ranking-pollo",
    title: "Resumen de sucursales (solo pollo)",
    description:
      "Ordena las sucursales por pollo beneficiado por defecto y muestra la venta de pollo, la venta mínima comparable, la venta registrada en esos días y la diferencia. También puedes ordenar por venta de pollo, diferencia, cumplimiento, merma o cobertura.",
    details: [
      "La diferencia es venta comparable − mínimo comparable. Un valor negativo significa que la sucursal no alcanzó el mínimo.",
      "La venta comparable se muestra como Comp. debajo de la venta de pollo solo cuando difiere de ella.",
      "El total suma las sucursales; el cumplimiento se pondera por kilos y la diferencia solo incluye sucursales con mínimo y venta comparables.",
      "El detalle diario de venta esperada está al abrir una sucursal.",
      "Pollo beneficiado, cumplimiento de kilos, merma y cobertura siguen siendo indicadores de pollo.",
      "La venta de Entradas y ventas se usa en la comparación de la venta esperada, no en la venta de pollo del resumen.",
    ],
  },
  {
    id: "pollo-beneficiado",
    title: "Pollo Beneficiado",
    description: "Piezas registradas en la categoría Matados.",
    details: [
      "Sirve para comparar producción contra venta.",
      "El promedio por día se calcula sobre los días con reporte.",
    ],
  },
  {
    id: "venta-esperada",
    title: "Venta esperada vs vendida (kg y dinero)",
    description:
      "Kilos que deberían venderse según el peso promedio de cada remesa, menos 250 gramos de merma por pollo, multiplicado por los pollos vendidos. En dinero, el mínimo usa el último precio de venta del producto de referencia de cada sucursal.",
    details: [
      "Se calcula por cada venta de remesa. Si un día hay ventas de varias remesas, se suman.",
      "En el consolidado, el resumen por sucursal muestra el mínimo comparable, la venta comparable y la diferencia. El detalle diario y el cambio entre dinero y kilos están al abrir una sucursal.",
      "Solo se incluyen ventas con peso promedio de remesa y kilos vendidos registrados; las demás se avisan en el detalle de la sucursal.",
      "El mínimo en dinero usa el último precio de venta registrado del producto de referencia de cada día, no el precio más bajo del periodo. La venta total incluye todos los días; la diferencia usa solo los días comparables.",
      "Se permite 0.5% de tolerancia por redondeo. Las ventas con monto cero y los días sin precio se avisan en el detalle de la sucursal.",
    ],
  },
  {
    id: "ticket-promedio",
    title: "Ticket Promedio",
    description: "Venta Real dividida entre los tickets reales del periodo.",
    details: [
      "Solo cuenta tickets con al menos una venta real.",
      "Sube cuando los clientes agregan complementos al pollo.",
    ],
  },
  {
    id: "perdida-neta",
    title: "Pérdida Neta (Merma)",
    description:
      "Merma registrada sin contar la tripa, que es merma operativa.",
    details: [
      "La nota bajo el número muestra la merma total del periodo.",
      "Un incremento respecto al periodo anterior se marca en rojo.",
    ],
  },
  {
    id: "sucursales-reportando",
    title: "Sucursales Reportando",
    description:
      "Sucursales con al menos un día de reporte dentro del periodo.",
    details: [
      "Si una sucursal no reporta, no se cuenta como venta en cero.",
      "El aviso de cobertura lista las sucursales sin reporte o con días faltantes.",
    ],
  },
];

export const REPORTS_SECTIONS: HelpSection[] = [
  {
    id: "flujo",
    title: "Cómo moverse en el reporte",
    content:
      "Empieza con los indicadores generales y la tendencia. Después revisa el resumen por sucursal para ver qué sucursal produce y vende más pollo, cuál se movió respecto al periodo anterior y cuál no alcanzó el mínimo. Haz clic en una sucursal para abrir su detalle, y en cualquier producto del catálogo para ver cómo se vende en cada sucursal.",
  },
  {
    id: "cobertura",
    title: "Cobertura: sin reporte no es cero",
    content:
      "Los promedios solo consideran días con reporte. Si una sucursal no subió su reporte, esos días no cuentan como venta en cero. El aviso de cobertura te dice cuántas sucursales reportaron y cuáles tienen días faltantes.",
  },
  {
    id: "excluidas",
    title: "Sucursales excluidas",
    content:
      "En Desempeño → Sucursales excluidas se pueden marcar sucursales que no deben participar en los análisis. Reportes y Ganancias las ignoran por completo y muestran una nota con los nombres y motivos.",
  },
  {
    id: "cancelaciones",
    title: "Cancelaciones",
    content:
      "Las cancelaciones se restan de los totales. La matriz de productos y el detalle indican cuándo un producto incluye cancelaciones para que la diferencia no sorprenda.",
  },
  {
    id: "tops",
    title: "Productos estrella y catálogo",
    content:
      "Los tops nunca muestran Merma ni Matados. Con las casillas Ocultar en tops puedes esconder también pollo y huevo, que suelen ocupar los primeros lugares, y ver qué sigue. La búsqueda y el catálogo paginado permiten encontrar cualquier producto, aunque no esté en el top.",
  },
  {
    id: "merma",
    title: "¿De dónde sale la Pérdida Neta (merma)?",
    content:
      "La merma se separa en dos: la tripa, que es merma operativa, y el resto, que es la pérdida neta (lo que realmente se pierde). La tarjeta muestra la pérdida neta y debajo la merma total, que incluye la tripa. Haz clic en la tarjeta para ver el desglose por producto y por sucursal; desde ahí puedes abrir el detalle diario de cada producto.",
  },
  {
    id: "venta-esperada",
    title: "¿Cómo se calcula la venta esperada?",
    content:
      "Por cada venta de remesa: (peso promedio del pollo de la remesa − 0.25 kg) × pollos vendidos. El peso promedio sale de los kilos y pollos de la remesa. Si un día hay ventas de varias remesas, se suman. La comparación usa los kilos registrados en Entradas y Ventas. En dinero, el mínimo es kg esperados × el último precio de venta del producto de referencia de cada día; la venta total incluye todos los días y la diferencia usa solo los días comparables. Se permite 0.5% de tolerancia por redondeo. Si una remesa no tiene peso promedio, la venta no tiene kilos registrados, falta el precio de referencia o la venta tiene monto cero, la sección lo avisa.",
  },
  {
    id: "abc",
    title: "Clases ABC",
    content:
      "Sirve para ver rápido qué productos importan más. Se ordenan de mayor a menor venta: la clase A son los que juntos hacen el 80% de la venta (productos clave), la B los que llevan el acumulado al 95% (venta media) y la C el resto (baja rotación). Ejemplo: si con 5 productos ya cubres el 80% del periodo, esos 5 son A; los siguientes que llegan al 95% son B; el resto, C. Se calcula con todo el catálogo del periodo, sin Merma ni Matados, y no cambia al buscar ni al paginar: solo cambia si ocultas pollo o huevo en Ocultar en tops.",
  },
  {
    id: "dinero-recibido",
    title: "Reporte de dinero recibido",
    content:
      "En Reportes › Dinero recibido el filtro es por fecha de recepción: muestra el dinero que llegó en ese rango, aunque el periodo de cuentas que cubre sea anterior. Hay una fila por sucursal: si en el rango hay varias recepciones de la misma sucursal, los montos se suman, Cuentas desde y Cuentas hasta abarcan del primer al último periodo y Recibido el lista todas las fechas de recepción. Las columnas por unidad de negocio salen del desglose recibido capturado al registrar la recepción; si falta en una o más recepciones, las celdas muestran — y la fila indica Sin desglose o Desglose parcial, pero el monto recibido siempre está incluido en Total recibido. La casilla Sin pollo quita la columna POLLO y su monto del total; las recepciones sin desglose que incluyen pollo se omiten y se avisa cuántas fueron. La exportación a Excel lleva las mismas columnas, totales, notas y el nombre del archivo indica si es sin pollo.",
  },
  {
    id: "periodos",
    title: "Comparación de periodos",
    content:
      "Los porcentajes de cambio comparan contra la ventana anterior de la misma duración. Por ejemplo, una semana contra la semana inmediata anterior.",
  },
];

export const REPORTS_FAQ: HelpFaqItem[] = [
  {
    q: "¿Por qué el total no coincide con lo que veo en otra pantalla?",
    a: "Revisa si el periodo incluye días sin reporte, si hay sucursales excluidas en Desempeño o si las casillas para ocultar pollo/huevo están activas. Los indicadores y el resumen por sucursal siempre incluyen todas las sucursales activas.",
  },
  {
    q: "¿Por qué no encuentro un producto en el top?",
    a: "Los tops excluyen Merma y Matados, y puedes estar ocultando pollo o huevo. Usa la búsqueda o el catálogo para localizarlo.",
  },
  {
    q: "¿Por qué la venta de pollo del resumen por sucursal no coincide con la de Sucursales?",
    a: "El resumen por sucursal usa los reportes de ventas de sucursal. La tarjeta Venta de pollo de la página Sucursales usa Entradas y ventas. El detalle de venta esperada de cada sucursal compara ambas fuentes.",
  },
  {
    q: "¿De dónde salen los datos?",
    a: "De los reportes de punto de venta que se suben en Reportes › Importar o que envía la aplicación de sucursal. Cada reporte se agrega por sucursal y día.",
  },
  {
    q: "¿Por qué una sucursal no aparece por ningún lado?",
    a: "Probablemente está excluida en Desempeño → Sucursales excluidas. La nota superior del reporte muestra las sucursales excluidas y el motivo.",
  },
  {
    q: "¿Qué significa 'incluye cancelaciones'?",
    a: "Que en el periodo hubo cancelaciones para ese producto, y ya están restadas del total.",
  },
];
