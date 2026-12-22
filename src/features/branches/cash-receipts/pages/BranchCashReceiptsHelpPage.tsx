import { Link, useParams } from "react-router-dom";
import { Button } from "flowbite-react";
import { HiArrowLeft } from "react-icons/hi";

const sections = [
  {
    title: "¿Qué es una recepción?",
    body: "Es el dinero que una sucursal envía a la oficina por un rango de días. Puede llegar en efectivo con el chofer o por depósito bancario. Cada recepción es independiente y cubre un periodo específico.",
  },
  {
    title: "¿Cómo se calcula el esperado?",
    body: "Se suman las ventas del punto de venta del periodo y se restan los gastos de la sucursal. No se incluyen Merma ni Matados. Si un día no tiene reporte POS, se muestra una advertencia y el monto puede estar incompleto.",
  },
  {
    title: "¿Qué diferencia hay entre el saldo por días y el saldo anterior?",
    body: "El saldo por días es el dinero esperado de fechas que todavía no tienen recepción. El saldo anterior es la diferencia acumulada de recepciones que se recibieron incompletas o con sobrante. Se muestran por separado para que una recepción nueva no cambie el esperado de su propio periodo.",
  },
  {
    title: "¿Qué pasa con las ventas de remesa?",
    body: "Cuando se confirma una recepción, las ventas de remesa de la sucursal dentro del periodo quedan marcadas como cubiertas por esa recepción. Ya no es necesario marcarlas una por una.",
  },
  {
    title: "¿Cómo se corrige una recepción?",
    body: "Las recepciones no se editan. Si hubo un error, un administrador puede anular la última recepción de la sucursal y registrarla de nuevo. Al anular, se revierten las ventas cubiertas por esa recepción.",
  },
  {
    title: "¿Qué muestra el esperado por unidad de negocio?",
    body: "Está en la pestaña Pendientes, en la vista Esperado por unidad. Por defecto se muestran los últimos 7 días completos; puedes cambiar el rango con las fechas. El botón alterna entre todo el esperado del rango y solo los días sin recepción. Incluye días ya recibidos y no incluye el saldo anterior; el pendiente por días se muestra en el resumen de arriba. Las unidades con importe negativo aparecen en la leyenda y no se grafican. Usa el selector Sucursal de la vista o el filtro compartido de sucursales; ambos comparten la misma selección y se aplican a Pendientes, Esperado por unidad y Recepciones. El rango solo afecta esta vista, no la tabla de pendientes ni Recepciones.",
  },
  {
    title: "¿Qué muestra el reporte de dinero recibido?",
    body: "Está en la pestaña Recepciones, en la vista Por sucursal. El filtro es por fecha de recepción: muestra el dinero que llegó en ese rango, aunque el periodo de cuentas que cubre sea anterior. Hay una fila por sucursal: si hay varias recepciones, los montos se suman, Cuentas desde y Cuentas hasta abarcan del primer al último periodo y Recibido el muestra la primera fecha con +N; al pasar el cursor, enfocar o tocar +N se ven todas las fechas. Haz clic en una sucursal para ver las recepciones que componen su fila. Las columnas por unidad de negocio salen del desglose recibido capturado; si falta, las celdas muestran — y la fila indica Sin desglose o Desglose parcial, pero el monto siempre está incluido en Total recibido. Al hacer clic en Sin desglose o Desglose parcial se abre la recepción que necesita revisión; si hay varias, se despliega la lista para elegir la correcta. La casilla Sin pollo quita la columna POLLO y su monto del total; las recepciones sin desglose que incluyen pollo se omiten con un aviso que explica que solo se registró el monto total y lista cada recepción; al hacer clic en una recepción omitida también se abre su detalle. La exportación a Excel lleva todas las fechas, las mismas columnas, totales y notas; si hay recepciones omitidas, agrega una hoja Omitidas sin desglose con la misma lista.",
  },
  {
    title: "¿Qué significa “Sin desglose” o “Desglose parcial”?",
    body: "Una recepción puede guardarse solo con el monto total, sin dividir cuánto llegó por unidad de negocio; eso es Sin desglose. Desglose parcial significa que se capturó el recibido de algunas unidades, pero falta el de otras o falta asignar parte del total. El detalle de la recepción explica en palabras qué falta, muestra las unidades pendientes y resalta las celdas con —. El monto total recibido sí está incluido en los reportes. Para corregirlo, un administrador puede anular la recepción y registrarla de nuevo con el desglose completo.",
  },
  {
    title: "¿Qué muestra la vista Una por una?",
    body: "Está en Recepciones → Una por una y muestra cada recepción por separado, incluidas las anuladas. Comparte el rango de fechas con la vista Por sucursal y permite filtrar por estado: Todas, Confirmadas o Anuladas. Haz clic en cualquier recepción para abrir su detalle completo, revisar su desglose y, si eres administrador, anularla.",
  },
  {
    title: "¿Qué sucursales aparecen?",
    body: "Se ocultan las sucursales excluidas en Desempeño → Sucursales excluidas. No aparecen en pendientes, recepciones, configuración ni en el desglose por unidad de negocio.",
  },
];

export default function BranchCashReceiptsHelpPage() {
  const { slug } = useParams();

  return (
    <div className="mx-auto max-w-4xl space-y-8 p-6">
      <header className="flex flex-col gap-3 border-b border-slate-800 pb-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-white">
            Cómo leer la Conciliación de efectivo
          </h1>
          <p className="text-sm text-slate-400">
            Recepciones de efectivo o depósito, días pendientes y diferencias.
          </p>
        </div>
        <Link to={`/business/${slug}/conciliacion`}>
          <Button color="light" size="sm">
            <HiArrowLeft className="mr-2 h-4 w-4" />
            Volver a Conciliación de efectivo
          </Button>
        </Link>
      </header>

      {sections.map((section) => (
        <section
          key={section.title}
          className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/60 p-5"
        >
          <h2 className="text-lg font-semibold text-white">{section.title}</h2>
          <p className="text-sm leading-relaxed text-slate-300">
            {section.body}
          </p>
        </section>
      ))}
    </div>
  );
}
