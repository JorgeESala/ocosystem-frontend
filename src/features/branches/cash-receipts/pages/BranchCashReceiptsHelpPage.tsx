import { Link, useParams } from "react-router-dom";
import { Button } from "flowbite-react";
import { HiArrowLeft } from "react-icons/hi";

const sections = [
  {
    title: "¿Cómo me muevo entre las vistas?",
    body: "Arriba de la página hay una sola fila de pestañas: Pendientes, Esperado por unidad, Dinero recibido y Una por una. Cada pestaña abre directamente su vista y la dirección de la página recuerda cuál está abierta. El filtro de sucursales aplica a las cuatro. El rango de Esperado por unidad es independiente; Dinero recibido y Una por una comparten el rango de fecha de recepción.",
  },
  {
    title: "¿Qué es una recepción?",
    body: "Es el dinero que una sucursal envía a la oficina por un rango de días. Puede llegar en efectivo con el chofer o por depósito bancario. Cada recepción es independiente y cubre un periodo específico.",
  },
  {
    title: "¿Cómo se calcula el esperado?",
    body: "Se suman las ventas del punto de venta del periodo y se restan los gastos de la sucursal. No se incluyen Merma ni Matados. Si un día no tiene reporte POS, se muestra una advertencia y el monto puede estar incompleto.",
  },
  {
    title: "¿Se acumulan las diferencias entre recepciones?",
    body: "No. Cada recepción se compara solo contra el esperado de su propio periodo. Un faltante o sobrante no se arrastra a la siguiente recepción ni se suma a Pendientes. En Pendientes solo se muestra el esperado de los días que aún no tienen recepción. En Dinero recibido y Una por una se muestra un resumen del rango con Faltó y Sobró por separado, sin descontar uno de otro, además del conteo de recepciones sin diferencia.",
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
    body: "Es una vista propia de la página, en la pestaña Esperado por unidad. Por defecto se muestran los últimos 7 días completos; puedes cambiar el rango con las fechas. El botón alterna entre todo el esperado del rango y solo los días sin recepción. Al mostrar todo el rango incluye días ya recibidos; el botón solo pendiente deja únicamente los días sin recepción. Las diferencias de recepciones no se acumulan aquí; el pendiente por días se muestra en la vista Pendientes. Las unidades con importe negativo aparecen en la leyenda y no se grafican. Usa el selector Sucursal de la vista o el filtro compartido de sucursales; ambos comparten la misma selección y se aplican a Pendientes, Esperado por unidad, Dinero recibido y Una por una. El rango solo afecta esta vista, no la tabla de pendientes ni las vistas Dinero recibido y Una por una.",
  },
  {
    title: "¿Qué muestra el reporte de dinero recibido?",
    body: "Está en la pestaña Dinero recibido. El filtro es por fecha de recepción: muestra el dinero que llegó en ese rango, aunque el periodo de cuentas que cubre sea anterior. Hay una fila por sucursal: si hay varias recepciones, los montos se suman, Cuentas desde y Cuentas hasta abarcan del primer al último periodo y Recibido el muestra la primera fecha con +N; al pasar el cursor, enfocar o tocar +N se ven todas las fechas. Haz clic en una sucursal para ver las recepciones que componen su fila. Las columnas por unidad de negocio salen del desglose recibido capturado; si falta, las celdas muestran — y la fila indica Sin desglose o Desglose parcial, pero el monto siempre está incluido en Total recibido. Al hacer clic en Sin desglose o Desglose parcial se abre la recepción que necesita revisión; si hay varias, se despliega la lista para elegir la correcta. La casilla Sin pollo quita la columna POLLO y su monto del total; las recepciones sin desglose que incluyen pollo se omiten con un aviso que explica que solo se registró el monto total y lista cada recepción; al hacer clic en una recepción omitida también se abre su detalle. La exportación a Excel lleva todas las fechas, las mismas columnas, totales y notas; si hay recepciones omitidas, agrega una hoja Omitidas sin desglose con la misma lista.",
  },
  {
    title: "¿Qué muestra el resumen de diferencias del rango?",
    body: "Se muestra arriba de las vistas Dinero recibido y Una por una. Toma las recepciones confirmadas con fecha de recepción dentro del rango y del filtro de sucursales. Muestra por separado el total que Faltó y el total que Sobró, cada uno con su número de recepciones, y cuántas quedaron Sin diferencia (hasta $1.00). Incluye todas las recepciones confirmadas del rango aunque Sin pollo esté activado y no cambia con el filtro de estado de Una por una. No resta los sobrantes de los faltantes, no se acumula para la siguiente recepción y no se suma a Pendientes.",
  },
  {
    title: "¿Qué significa “Sin desglose” o “Desglose parcial”?",
    body: "Una recepción puede guardarse solo con el monto total, sin dividir cuánto llegó por unidad de negocio; eso es Sin desglose. Desglose parcial significa que se capturó el recibido de algunas unidades, pero falta el de otras o falta asignar parte del total. El detalle de la recepción explica en palabras qué falta, muestra las unidades pendientes y resalta las celdas con —. El monto total recibido sí está incluido en los reportes. Para corregirlo, un administrador puede anular la recepción y registrarla de nuevo con el desglose completo.",
  },
  {
    title: "¿Qué muestra la vista Una por una?",
    body: "Está en la pestaña Una por una y muestra cada recepción por separado, incluidas las anuladas. Comparte el rango de fechas con la vista Dinero recibido y permite filtrar por estado: Todas, Confirmadas o Anuladas. La columna Diferencia compara lo recibido contra el esperado del periodo de esa recepción; no hay un saldo acumulado entre recepciones. Haz clic en cualquier recepción para abrir su detalle completo, revisar su desglose y, si eres administrador, anularla.",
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
