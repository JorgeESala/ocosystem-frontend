export const InventoryEstimatedHelpContent = () => (
  <>
    Se calcula con el último conteo más las recepciones, menos las ventas y la
    merma del periodo.
  </>
);

export const InventoryDifferenceHelpContent = () => (
  <>
    La diferencia es lo contado menos el estimado. Si supera el umbral
    configurado, se genera una alerta.
  </>
);

export const InventoryCountedHelpContent = () => (
  <>
    Piezas contadas en el último conteo, expresadas en casilleros. 1 casillero =
    30 piezas.
  </>
);

export const InventoryDaysWithoutCountHelpContent = () => (
  <>
    Días transcurridos desde el último conteo. Al superar el límite configurado
    se genera una alerta.
  </>
);

export const InventoryLastCountHelpContent = () => (
  <>
    Fecha del conteo más reciente. Si la sucursal lleva demasiados días sin
    contar, se genera una alerta.
  </>
);

export const InventoryCountPhysicalHelpContent = () => (
  <>
    Cuenta todas las cajas, casilleros y piezas que haya en la sucursal. 1 caja
    = 360 piezas; 1 casillero = 30 piezas.
  </>
);

export const InventoryCountBaseHelpContent = () => (
  <>
    El primer conteo de una sucursal es la base. La diferencia se calculará a
    partir del siguiente conteo.
  </>
);

export const InventoryUnrecordedPurchasesHelpContent = () => (
  <>
    Compras que existieron pero no se capturaron en Recepción. Se suman al
    conteo anterior para calcular la diferencia.
  </>
);

export const InventoryTableHelpContent = () => (
  <>
    Contado: piezas del último conteo en casilleros. Estimado actual: último
    conteo + recepciones − ventas − merma. Diferencia: contado − estimado. Días
    sin conteo: tiempo desde el último conteo.
  </>
);

export const InventoryThresholdsHelpContent = () => (
  <>
    La advertencia marca una diferencia que conviene revisar; el crítico, una
    diferencia grave. Ambos se comparan contra el estimado.
  </>
);

export const InventoryMaxDaysHelpContent = () => (
  <>
    Si una sucursal pasa estos días sin contar, se genera una alerta de conteo
    pendiente.
  </>
);
