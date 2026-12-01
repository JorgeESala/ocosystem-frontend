import { describe, expect, it } from "vitest";
import { buildRouteOrderWorkbook } from "../utils/routeOrderExcel";
import type { RouteOrderPrintInput } from "../utils/routeOrderSheet";
import type { RouteOrderDraft } from "../types/routeOrder.types";

const draft: RouteOrderDraft = {
  orderId: 1,
  routeId: 1,
  orderDate: "2030-01-07",
  driverId: 1,
  driverName: "Chofer Uno",
  vehicleId: 1,
  vehicleName: "Camión Uno",
  tripId: null,
  notes: "",
  rows: [
    {
      key: "client-10",
      clientId: 10,
      clientName: "Cliente A",
      businessName: "Abarrotes A",
      localityName: "Centro",
      isInternalBranch: false,
      isInternalClient: false,
      headCount: "",
      quantity: "18",
      unitPrice: "65",
      feedText: "",
      eggText: "",
      weight: "",
      cashAmount: "",
      lastSalePricePerCarton: null,
      lastSalePricePerKg: null,
      vegetables: "Tomate",
      condiments: "",
      groceries: "",
      comments: "",
      added: false,
    },
    {
      key: "client-11",
      clientId: 11,
      clientName: "Cliente B",
      businessName: "Abarrotes B",
      localityName: "Centro",
      isInternalBranch: false,
      isInternalClient: false,
      headCount: "",
      quantity: "",
      unitPrice: "65",
      feedText: "",
      eggText: "",
      weight: "",
      cashAmount: "",
      lastSalePricePerCarton: null,
      lastSalePricePerKg: null,
      vegetables: "",
      condiments: "",
      groceries: "",
      comments: "",
      added: false,
    },
  ],
};

const input: RouteOrderPrintInput = {
  unitType: "EGG",
  routeName: "Ruta Centro",
  date: "2030-01-07",
  driverName: "Chofer Uno",
  vehicleName: "Camión Uno",
  currentEggPricePerCarton: 65,
  currentEggPricePerBox: 780,
  currentEggPriceEffectiveFrom: "2030-01-01",
  hideEmptyRows: true,
  draft,
};

describe("routeOrderExcel", () => {
  it("genera un resumen y una hoja por ruta con el formato de la hoja", async () => {
    const workbook = await buildRouteOrderWorkbook([input]);

    expect(workbook.worksheets.map((sheet) => sheet.name)).toContain("Resumen");
    expect(workbook.worksheets.map((sheet) => sheet.name)).toContain(
      "Ruta Centro",
    );

    const summary = workbook.getWorksheet("Resumen");
    expect(summary?.getCell("A1").value).toContain("RESUMEN DE PEDIDOS");

    const sheet = workbook.getWorksheet("Ruta Centro");
    expect(sheet?.pageSetup.orientation).toBe("portrait");
    expect(sheet?.getCell("A1").value).toContain("PEDIDO DE RUTA");
    expect(sheet?.getCell("G1").value).toContain("FECHA");
    expect(sheet?.getCell("A3").value).toBe("No.");
    expect(sheet?.getCell("B3").value).toBe("Cliente");
    expect(sheet?.getCell("C3").value).toBe("Huevo");
    expect(sheet?.getCell("D3").value).toBe("Verduras");
    expect(sheet?.getCell("E3").value).toBe("Condimentos");
    expect(sheet?.getCell("F3").value).toBe("Abarrotes");
    expect(sheet?.getCell("G3").value).toBe("Total");
    expect(sheet?.getCell("H3").value).toBe("Firma");
    expect(sheet?.getCell("I3").value).toBe("Comentarios");
    expect(sheet?.getCell("A4").value).toBe(1);
    expect(sheet?.getCell("B4").value).toBe("Cliente A\nAbarrotes A\nCentro");
    expect(sheet?.getCell("C4").value).toBe(18);
    expect(sheet?.getCell("D4").value).toBe("Tomate");
    expect(sheet?.getCell("G4").value).toBe(1170);
    expect(sheet?.getCell("H4").value).toBe("");
    expect(sheet?.getCell("C4").numFmt).toBe("0");
    expect(sheet?.getCell("G4").numFmt).toContain("$");
    expect(sheet?.getColumn(8).width).toBeGreaterThanOrEqual(18);
    expect(sheet?.getColumn(9).width).toBeLessThanOrEqual(16);
    expect(sheet?.getColumn(8).width).toBeGreaterThan(
      sheet?.getColumn(9).width ?? 0,
    );
    expect(
      (
        workbook as unknown as {
          _themes?: Record<string, string>;
        }
      )._themes?.theme1,
    ).toContain("6AAC90");

    const values: unknown[] = [];
    sheet?.eachRow((row) => {
      values.push(row.values);
    });
    const content = JSON.stringify(values);
    expect(content).not.toContain("CLIENTES EXTERNOS");
    expect(content).not.toContain("Precio por casillero");
    expect(content).not.toContain("Precio por caja");
    expect(content).not.toContain("Verduras (kilos)");
    expect(content).not.toContain("Precio actual del huevo");
    expect(content).toContain("TOTAL DE CAJAS");
    expect(content).toContain("TOTAL DEL PEDIDO");
    expect(content).toContain("Cliente A");
    expect(content).not.toContain("Cliente B");
    expect(content).toContain("1170");
    expect(content).toContain("1.5");

    const summaryValues: unknown[] = [];
    summary?.eachRow((row) => {
      summaryValues.push(row.values);
    });
    const summaryContent = JSON.stringify(summaryValues);
    expect(summaryContent).not.toContain("Externos");
    expect(summaryContent).toContain("Total");
    expect(summary?.getCell("I3").value).toBe("Casilleros");
  });

  it("combina internos y externos por localidad en una sola tabla", async () => {
    const base = draft.rows[0];
    const mixedDraft: RouteOrderDraft = {
      ...draft,
      rows: [
        {
          ...base,
          key: "client-20",
          clientId: 20,
          clientName: "Centro Externo A",
          localityId: 1,
          localityName: "Centro",
          isInternalClient: false,
          quantity: "10",
        },
        {
          ...base,
          key: "client-21",
          clientId: 21,
          clientName: "Centro Interno B",
          localityId: 1,
          localityName: "Centro",
          isInternalClient: true,
          quantity: "5",
        },
        {
          ...base,
          key: "client-22",
          clientId: 22,
          clientName: "Centro Externo C",
          localityId: 1,
          localityName: "Centro",
          isInternalClient: false,
          quantity: "7",
        },
        {
          ...base,
          key: "client-23",
          clientId: 23,
          clientName: "Norte Externo D",
          localityId: 2,
          localityName: "Norte",
          isInternalClient: false,
          quantity: "3",
        },
        {
          ...base,
          key: "client-24",
          clientId: 24,
          clientName: "Norte Interno E",
          localityId: 2,
          localityName: "Norte",
          isInternalClient: true,
          quantity: "4",
        },
      ],
    };
    const workbook = await buildRouteOrderWorkbook([
      { ...input, draft: mixedDraft },
    ]);
    const sheet = workbook.getWorksheet("Ruta Centro");

    expect(sheet?.getCell("A3").value).toBe("No.");
    expect(sheet?.getCell("B4").value).toContain("Centro Interno B");
    expect(sheet?.getCell("B5").value).toContain("Centro Externo A");
    expect(sheet?.getCell("B6").value).toContain("Centro Externo C");
    expect(sheet?.getCell("B7").value).toContain("Norte Interno E");
    expect(sheet?.getCell("B8").value).toContain("Norte Externo D");
    expect(sheet?.getCell("A4").value).toBe(1);
    expect(sheet?.getCell("A8").value).toBe(5);

    const values: unknown[] = [];
    sheet?.eachRow((row) => {
      values.push(row.values);
    });
    const content = JSON.stringify(values);
    expect(content).not.toContain("CLIENTES INTERNOS");
    expect(content).not.toContain("CLIENTES EXTERNOS");
    expect(content).not.toContain("SUBTOTAL");
    const labels = sheet?.getColumn(1).values ?? [];
    expect(labels.filter((value) => value === "TOTAL DE CAJAS")).toHaveLength(
      1,
    );
    expect(labels.filter((value) => value === "TOTAL DEL PEDIDO")).toHaveLength(
      1,
    );

    const summary = workbook.getWorksheet("Resumen");
    const summaryValues: unknown[] = [];
    summary?.eachRow((row) => {
      summaryValues.push(row.values);
    });
    const summaryContent = JSON.stringify(summaryValues);
    expect(summaryContent).toContain("Internos");
    expect(summaryContent).toContain("Externos");
    expect(summaryContent).toContain("Total");
  });

  it("incluye filas sin pedido cuando hideEmptyRows está apagado", async () => {
    const base = draft.rows[0];
    const mixedDraft: RouteOrderDraft = {
      ...draft,
      rows: [
        {
          ...base,
          key: "client-30",
          clientId: 30,
          clientName: "Centro Externo Vacio",
          localityId: 1,
          localityName: "Centro",
          isInternalClient: false,
          quantity: "",
          vegetables: "",
          comments: "",
        },
        {
          ...base,
          key: "client-31",
          clientId: 31,
          clientName: "Centro Interno Con Pedido",
          localityId: 1,
          localityName: "Centro",
          isInternalClient: true,
          quantity: "5",
          comments: "",
        },
      ],
    };
    const workbook = await buildRouteOrderWorkbook([
      { ...input, hideEmptyRows: false, draft: mixedDraft },
    ]);
    const sheet = workbook.getWorksheet("Ruta Centro");

    expect(sheet?.getCell("B4").value).toContain("Centro Interno Con Pedido");
    expect(sheet?.getCell("B5").value).toContain("Centro Externo Vacio");
    expect(sheet?.getCell("A4").value).toBe(1);
    expect(sheet?.getCell("A5").value).toBe(2);

    const filteredWorkbook = await buildRouteOrderWorkbook([
      { ...input, hideEmptyRows: true, draft: mixedDraft },
    ]);
    const filteredSheet = filteredWorkbook.getWorksheet("Ruta Centro");
    expect(filteredSheet?.getCell("B4").value).toContain(
      "Centro Interno Con Pedido",
    );
    expect(filteredSheet?.getCell("B5").value ?? null).toBeNull();
    expect(filteredSheet?.getCell("A5").value ?? null).toBeNull();
  });

  it("agrupa localidades no contiguas y pone sus internos primero", async () => {
    const base = draft.rows[0];
    const mixedDraft: RouteOrderDraft = {
      ...draft,
      rows: [
        {
          ...base,
          key: "client-40",
          clientId: 40,
          clientName: "Centro Externo A",
          localityId: 1,
          localityName: "Centro",
          isInternalClient: false,
          quantity: "10",
        },
        {
          ...base,
          key: "client-41",
          clientId: 41,
          clientName: "Norte Interno B",
          localityId: 2,
          localityName: "Norte",
          isInternalClient: true,
          quantity: "5",
        },
        {
          ...base,
          key: "client-42",
          clientId: 42,
          clientName: "Centro Interno C",
          localityId: 1,
          localityName: "Centro",
          isInternalClient: true,
          quantity: "7",
        },
      ],
    };
    const workbook = await buildRouteOrderWorkbook([
      { ...input, hideEmptyRows: false, draft: mixedDraft },
    ]);
    const sheet = workbook.getWorksheet("Ruta Centro");

    expect(sheet?.getCell("B4").value).toContain("Centro Interno C");
    expect(sheet?.getCell("B5").value).toContain("Centro Externo A");
    expect(sheet?.getCell("B6").value).toContain("Norte Interno B");
  });

  it("genera la hoja de pollo vivo con las columnas de control", async () => {
    const chickenDraft: RouteOrderDraft = {
      ...draft,
      rows: [
        {
          ...draft.rows[0],
          headCount: "50",
          quantity: "",
          unitPrice: "35",
          feedText: "485",
          eggText: "4.85",
          weight: "219.616",
          cashAmount: "11200.50",
          comments: "10 GY 10 MD",
        },
      ],
    };
    const workbook = await buildRouteOrderWorkbook([
      {
        ...input,
        unitType: "LIVE_CHICKEN",
        draft: chickenDraft,
        currentEggPricePerCarton: null,
        currentEggPricePerBox: null,
        currentEggPriceEffectiveFrom: null,
      },
    ]);

    const sheet = workbook.getWorksheet("Ruta Centro");
    expect(sheet?.pageSetup.orientation).toBe("portrait");
    expect(sheet?.getCell("A1").value).toBe("PEDIDO DE RUTA · Ruta Centro");
    expect(sheet?.getCell("A1").alignment?.wrapText).toBe(true);
    expect(sheet?.getCell("E1").value).toBe("Lunes");
    expect(sheet?.getCell("G1").value).toContain("FECHA");
    expect(sheet?.getCell("A3").value).toBe("No.");
    expect(sheet?.getCell("B3").value).toBe("Cliente");
    expect(sheet?.getCell("C3").value).toBe("Pollo");
    expect(sheet?.getCell("D3").value).toBe("Alimento");
    expect(sheet?.getCell("E3").value).toBe("Huevo");
    expect(sheet?.getCell("F3").value).toBe("Peso");
    expect(sheet?.getCell("G3").value).toBe("Efectivo");
    expect(sheet?.getCell("H3").value).toBe("Firma");
    expect(sheet?.getCell("I3").value).toBe("Comentarios");
    expect(sheet?.getCell("A4").value).toBe(1);
    expect(sheet?.getCell("B4").value).toBe("Cliente A\nAbarrotes A\nCentro");
    expect(sheet?.getCell("C4").value).toBe(50);
    expect(sheet?.getCell("D4").value).toBe("485");
    expect(sheet?.getCell("E4").value).toBe("4.85");
    expect(sheet?.getCell("F4").value).toBe(219.616);
    expect(sheet?.getCell("G4").value).toBe(11200.5);
    expect(sheet?.getCell("H4").value).toBe("");
    expect(sheet?.getCell("F4").numFmt).toBe("0.###");
    expect(sheet?.getCell("G4").numFmt).toContain("$");
    expect(sheet?.getColumn(1).width).toBeGreaterThanOrEqual(6);
    expect(sheet?.getColumn(3).width).toBeGreaterThanOrEqual(8);
    expect(sheet?.getColumn(5).width).toBeGreaterThanOrEqual(9);
    expect(sheet?.getColumn(6).width).toBeGreaterThanOrEqual(9);
    expect(sheet?.getColumn(7).width).toBeGreaterThanOrEqual(12);
    expect(sheet?.getColumn(8).width).toBeGreaterThanOrEqual(18);
    expect(sheet?.getColumn(9).width).toBeLessThanOrEqual(16);
    expect(sheet?.getColumn(8).width).toBeGreaterThan(
      sheet?.getColumn(9).width ?? 0,
    );

    const values: unknown[] = [];
    sheet?.eachRow((row) => {
      values.push(row.values);
    });
    const content = JSON.stringify(values);
    expect(content).toContain("TOTAL DE POLLOS");
    expect(content).toContain("10 GY 10 MD");
    expect(content).not.toContain("Precio por kilo");
    expect(content).not.toContain("Últ. vendido");
    expect(content).not.toContain('"Negocio"');
    expect(content).not.toContain('"Localidad"');
    expect(content).not.toContain('"Verduras"');
    expect(content).not.toContain('"Condimentos"');
    expect(content).not.toContain('"Abarrotes"');
    expect(content).not.toContain("TOTAL DEL PEDIDO");

    const summary = workbook.getWorksheet("Resumen");
    expect(summary?.getCell("I3").value).toBe("Pollo");
    expect(summary?.getCell("J3").value ?? null).toBeNull();
  });

  it("deja en blanco peso y efectivo cuando no se capturan", async () => {
    const chickenDraft: RouteOrderDraft = {
      ...draft,
      rows: [
        {
          ...draft.rows[0],
          headCount: "50",
          quantity: "",
          unitPrice: "35",
          feedText: "",
          eggText: "",
          weight: "",
          cashAmount: "",
        },
      ],
    };
    const workbook = await buildRouteOrderWorkbook([
      {
        ...input,
        unitType: "LIVE_CHICKEN",
        draft: chickenDraft,
        currentEggPricePerCarton: null,
        currentEggPricePerBox: null,
        currentEggPriceEffectiveFrom: null,
      },
    ]);

    const sheet = workbook.getWorksheet("Ruta Centro");
    expect(sheet?.getCell("F4").value).toBe("");
    expect(sheet?.getCell("G4").value).toBe("");
  });

  it("numera consecutivamente internos y externos en pollo vivo", async () => {
    const mixedDraft: RouteOrderDraft = {
      ...draft,
      rows: [
        {
          ...draft.rows[0],
          isInternalBranch: true,
          clientName: "Sucursal Interna",
          headCount: "10",
          quantity: "",
        },
        {
          ...draft.rows[0],
          key: "client-11",
          clientId: 11,
          clientName: "Cliente Externo",
          isInternalBranch: false,
          headCount: "20",
          quantity: "",
        },
      ],
    };
    const workbook = await buildRouteOrderWorkbook([
      {
        ...input,
        unitType: "LIVE_CHICKEN",
        draft: mixedDraft,
        currentEggPricePerCarton: null,
        currentEggPricePerBox: null,
        currentEggPriceEffectiveFrom: null,
      },
    ]);

    const sheet = workbook.getWorksheet("Ruta Centro");
    const rowNumbers = sheet
      ?.getColumn(1)
      .values.filter((value): value is number => typeof value === "number");

    expect(rowNumbers).toEqual([1, 2]);
  });

  it("combina internos y externos y mantiene el resumen separado", async () => {
    const mixedDraft: RouteOrderDraft = {
      ...draft,
      rows: [
        {
          ...draft.rows[0],
          isInternalBranch: true,
          clientName: "Sucursal Centro",
          quantity: "12",
          comments: "",
        },
        {
          ...draft.rows[0],
          key: "client-11",
          clientId: 11,
          clientName: "Cliente Externo",
          quantity: "6",
          comments: "",
        },
      ],
    };
    const workbook = await buildRouteOrderWorkbook([
      { ...input, draft: mixedDraft },
    ]);

    const sheet = workbook.getWorksheet("Ruta Centro");
    const values: unknown[] = [];
    sheet?.eachRow((row) => {
      values.push(row.values);
    });
    const content = JSON.stringify(values);
    expect(content).not.toContain("CLIENTES INTERNOS");
    expect(content).not.toContain("CLIENTES EXTERNOS");
    expect(content).toContain("TOTAL DEL PEDIDO");
    expect(sheet?.getCell("A3").value).toBe("No.");
    expect(sheet?.getCell("B3").value).toBe("Cliente");
    expect(sheet?.getCell("I3").value).toBe("Comentarios");
    expect(sheet?.getCell("B4").value).toContain("Sucursal Centro");
    expect(sheet?.getCell("B5").value).toContain("Cliente Externo");
    expect(content).not.toContain("Cliente B");

    const summary = workbook.getWorksheet("Resumen");
    const summaryValues: unknown[] = [];
    summary?.eachRow((row) => {
      summaryValues.push(row.values);
    });
    const summaryContent = JSON.stringify(summaryValues);
    expect(summaryContent).toContain("Internos");
    expect(summaryContent).toContain("Externos");
  });
});
