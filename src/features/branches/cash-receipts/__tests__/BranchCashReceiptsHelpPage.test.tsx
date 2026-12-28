import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import BranchCashReceiptsHelpPage from "../pages/BranchCashReceiptsHelpPage";

describe("BranchCashReceiptsHelpPage", () => {
  it("explains receptions, pending days and per-reception differences", () => {
    render(
      <MemoryRouter initialEntries={["/business/sucursales/conciliacion/help"]}>
        <Routes>
          <Route
            path="/business/:slug/conciliacion/help"
            element={<BranchCashReceiptsHelpPage />}
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      screen.getByText("Cómo leer la Conciliación de efectivo"),
    ).toBeTruthy();
    expect(screen.getByText("¿Cómo me muevo entre las vistas?")).toBeTruthy();
    expect(
      screen.getByText(
        /una sola fila de pestañas: Pendientes, Esperado por unidad, Dinero recibido y Una por una/,
      ),
    ).toBeTruthy();
    expect(screen.getByText("¿Qué es una recepción?")).toBeTruthy();
    expect(
      screen.getByText("¿Se acumulan las diferencias entre recepciones?"),
    ).toBeTruthy();
    expect(
      screen.getByText(
        /Un faltante o sobrante no se arrastra a la siguiente recepción/,
      ),
    ).toBeTruthy();
    expect(
      screen.getByText("¿Qué muestra el reporte de dinero recibido?"),
    ).toBeTruthy();
    expect(
      screen.getByText("¿Qué muestra el resumen de diferencias del rango?"),
    ).toBeTruthy();
    expect(
      screen.getByText(/No resta los sobrantes de los faltantes/),
    ).toBeTruthy();
    expect(
      screen.getByText("¿Qué significa “Sin desglose” o “Desglose parcial”?"),
    ).toBeTruthy();
    expect(screen.getByText("¿Qué muestra la vista Una por una?")).toBeTruthy();
    expect(
      screen.getByText(
        /se aplican a Pendientes, Esperado por unidad, Dinero recibido y Una por una/,
      ),
    ).toBeTruthy();
    expect(
      screen.getByText(
        /agrega una hoja Omitidas sin desglose con la misma lista/,
      ),
    ).toBeTruthy();
  });
});
