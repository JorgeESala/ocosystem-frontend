import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import ExpectedByUnitCard from "../components/ExpectedByUnitCard";

vi.mock("recharts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("recharts")>();
  const { MockResponsiveContainer } = await import("@/test/rechartsMock");
  return { ...actual, ResponsiveContainer: MockResponsiveContainer };
});

describe("ExpectedByUnitCard", () => {
  const branches = [
    {
      branchId: 1,
      branchName: "Norte",
      expectedByBusinessUnit: [
        { businessUnitId: 1, businessUnitName: "Pollo", expectedCash: 300 },
        { businessUnitId: 2, businessUnitName: "Huevo", expectedCash: 100 },
      ],
    },
    {
      branchId: 2,
      branchName: "Sur",
      expectedByBusinessUnit: [
        { businessUnitId: 1, businessUnitName: "Pollo", expectedCash: 100 },
        { businessUnitId: 2, businessUnitName: "Huevo", expectedCash: 100 },
      ],
    },
    {
      branchId: 3,
      branchName: "Centro",
      expectedByBusinessUnit: [
        { businessUnitId: 3, businessUnitName: "Merma", expectedCash: -50 },
      ],
    },
    {
      branchId: 4,
      branchName: "Sin datos",
    },
  ] as never;

  const globalItems = [
    { businessUnitId: 1, businessUnitName: "Pollo", expectedCash: 400 },
    { businessUnitId: 2, businessUnitName: "Huevo", expectedCash: 200 },
    { businessUnitId: 3, businessUnitName: "Merma", expectedCash: -50 },
  ];

  const renderCard = (
    items = globalItems,
    branchList: unknown[] = branches,
  ) =>
    render(
      <ExpectedByUnitCard
        asOf="2026-10-14"
        items={items}
        branches={branchList as never}
      />,
    );

  it("shows the global positive and negative units by default", () => {
    renderCard();

    expect(screen.getByText("Esperado por unidad de negocio")).toBeTruthy();
    expect(screen.getByText(/incluye días ya recibidos/)).toBeTruthy();
    expect(
      (
        screen.getByRole("combobox", {
          name: "Sucursal del esperado",
        }) as HTMLSelectElement
      ).value,
    ).toBe("");
    expect(screen.getByText("$550.00")).toBeTruthy();
    expect(screen.getByText("$400.00")).toBeTruthy();
    expect(screen.getByText("$200.00")).toBeTruthy();
    expect(screen.getAllByText("66.7%").length).toBeGreaterThan(0);
    expect(screen.getAllByText("33.3%").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Negativo").length).toBeGreaterThan(0);
    expect(screen.getByText(/no se grafican/)).toBeTruthy();
    expect(screen.queryByText("Por sucursal")).toBeNull();
  });

  it("scopes the donut and legend to the selected branch", () => {
    renderCard();
    const select = screen.getByRole("combobox", {
      name: "Sucursal del esperado",
    });

    fireEvent.change(select, { target: { value: "1" } });

    expect(screen.getByText(/Rango completo de control.*Norte/)).toBeTruthy();
    expect(screen.getByText("$400.00")).toBeTruthy();
    expect(screen.getByText("$300.00")).toBeTruthy();
    expect(screen.getByText("$100.00")).toBeTruthy();
    expect(screen.getAllByText("75.0%").length).toBeGreaterThan(0);
    expect(screen.getAllByText("25.0%").length).toBeGreaterThan(0);
    expect(screen.queryByText("Merma")).toBeNull();

    fireEvent.change(select, { target: { value: "" } });

    expect(screen.getByText("$550.00")).toBeTruthy();
    expect(screen.getByText("Merma")).toBeTruthy();
  });

  it("shows the empty state when a branch has no expected detail", () => {
    renderCard();
    const select = screen.getByRole("combobox", {
      name: "Sucursal del esperado",
    });

    fireEvent.change(select, { target: { value: "4" } });

    expect(
      screen.getByText("Sin esperado para esta sucursal en el rango"),
    ).toBeTruthy();
  });

  it("shows an empty state for a branch without positive units", () => {
    renderCard();
    const select = screen.getByRole("combobox", {
      name: "Sucursal del esperado",
    });

    fireEvent.change(select, { target: { value: "3" } });

    expect(
      screen.getByText("Sin esperado para esta sucursal en el rango"),
    ).toBeTruthy();
    expect(screen.getByText("Merma")).toBeTruthy();
    expect(screen.getAllByText("Negativo").length).toBeGreaterThan(0);
  });

  it("shows the empty chart message when every visible unit is negative", () => {
    renderCard(
      [{ businessUnitId: 3, businessUnitName: "Merma", expectedCash: -50 }],
      [],
    );

    expect(
      screen.getByText("Sin importes positivos para graficar"),
    ).toBeTruthy();
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("returns to all branches when the selected branch is no longer available", () => {
    const { rerender } = renderCard();
    const select = screen.getByRole("combobox", {
      name: "Sucursal del esperado",
    });
    fireEvent.change(select, { target: { value: "1" } });

    rerender(
      <ExpectedByUnitCard
        asOf="2026-10-14"
        items={globalItems}
        branches={[branches[1], branches[2]] as never}
      />,
    );

    expect(
      (
        screen.getByRole("combobox", {
          name: "Sucursal del esperado",
        }) as HTMLSelectElement
      ).value,
    ).toBe("");
  });

  it("hides the selector when only one branch is visible", () => {
    renderCard(globalItems, [branches[0]] as never);

    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.getByText("$550.00")).toBeTruthy();
  });

  it("renders nothing without data", () => {
    const { container } = render(
      <ExpectedByUnitCard asOf="2026-10-14" items={[]} />,
    );

    expect(container.firstChild).toBeNull();
  });
});
