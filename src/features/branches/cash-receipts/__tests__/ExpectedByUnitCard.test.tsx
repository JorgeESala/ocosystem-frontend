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
      pendingExpectedByBusinessUnit: [
        { businessUnitId: 1, businessUnitName: "Pollo", expectedCash: 200 },
        { businessUnitId: 2, businessUnitName: "Huevo", expectedCash: 50 },
      ],
    },
    {
      branchId: 2,
      branchName: "Sur",
      expectedByBusinessUnit: [
        { businessUnitId: 1, businessUnitName: "Pollo", expectedCash: 100 },
        { businessUnitId: 2, businessUnitName: "Huevo", expectedCash: 100 },
      ],
      pendingExpectedByBusinessUnit: [
        { businessUnitId: 1, businessUnitName: "Pollo", expectedCash: 50 },
      ],
    },
    {
      branchId: 3,
      branchName: "Centro",
      expectedByBusinessUnit: [
        { businessUnitId: 3, businessUnitName: "Merma", expectedCash: -50 },
      ],
      pendingExpectedByBusinessUnit: [
        { businessUnitId: 3, businessUnitName: "Merma", expectedCash: -20 },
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

  const globalPendingItems = [
    { businessUnitId: 1, businessUnitName: "Pollo", expectedCash: 250 },
    { businessUnitId: 2, businessUnitName: "Huevo", expectedCash: 50 },
    { businessUnitId: 3, businessUnitName: "Merma", expectedCash: -20 },
  ];

  const renderCard = (
    items = globalItems,
    branchList: unknown[] = branches,
    range: { from?: Date | null; to?: Date | null } = {},
    isFetching = false,
    pendingItems = globalPendingItems,
    selectedBranchIds: number[] = [],
  ) => {
    const onExpectedFromChange = vi.fn();
    const onExpectedToChange = vi.fn();
    const onBranchSelectionChange = vi.fn();
    const branchOptions = (
      branchList as Array<{ branchId?: number; branchName?: string }>
    )
      .filter((branch) => branch?.branchId != null)
      .map((branch) => ({
        id: branch.branchId as number,
        name: branch.branchName ?? "",
      }));
    const utils = render(
      <ExpectedByUnitCard
        asOf="2026-10-14"
        items={items}
        pendingItems={pendingItems}
        branches={branchList as never}
        branchOptions={branchOptions}
        selectedBranchIds={selectedBranchIds}
        onBranchSelectionChange={onBranchSelectionChange}
        expectedFrom={range.from ?? null}
        expectedTo={range.to ?? null}
        onExpectedFromChange={onExpectedFromChange}
        onExpectedToChange={onExpectedToChange}
        isFetching={isFetching}
      />,
    );
    return {
      ...utils,
      onExpectedFromChange,
      onExpectedToChange,
      onBranchSelectionChange,
    };
  };

  it("shows the global positive and negative units by default", () => {
    renderCard();

    expect(screen.getByText("Esperado por unidad de negocio")).toBeTruthy();
    expect(screen.getByText(/incluye días ya recibidos/)).toBeTruthy();
    const select = screen.getByRole("combobox", {
      name: "Sucursal del esperado",
    }) as HTMLSelectElement;
    expect(select.value).toBe("");
    expect(screen.getByRole("option", { name: "Norte" })).toBeTruthy();
    expect(
      screen.getByRole("option", { name: "Todas las sucursales" }),
    ).toBeTruthy();
    expect(screen.getByText("$550.00")).toBeTruthy();
    expect(screen.getByText("$400.00")).toBeTruthy();
    expect(screen.getByText("$200.00")).toBeTruthy();
    expect(screen.getAllByText("66.7%").length).toBeGreaterThan(0);
    expect(screen.getAllByText("33.3%").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Negativo").length).toBeGreaterThan(0);
    expect(screen.getByText(/no se grafican/)).toBeTruthy();
    expect(screen.queryByText("Por sucursal")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Ver solo pendiente" }),
    ).toHaveAttribute("aria-pressed", "false");
  });

  it("syncs the quick branch selector with the shared filter", () => {
    const { onBranchSelectionChange } = renderCard();
    const select = screen.getByRole("combobox", {
      name: "Sucursal del esperado",
    }) as HTMLSelectElement;

    fireEvent.change(select, { target: { value: "1" } });
    expect(onBranchSelectionChange).toHaveBeenLastCalledWith([1]);

    fireEvent.change(select, { target: { value: "" } });
    expect(onBranchSelectionChange).toHaveBeenLastCalledWith([]);
  });

  it("shows single and multiple branch scopes from the shared filter", () => {
    const single = renderCard(
      globalItems,
      branches,
      {},
      false,
      globalPendingItems,
      [1],
    );
    expect(
      (
        screen.getByRole("combobox", {
          name: "Sucursal del esperado",
        }) as HTMLSelectElement
      ).value,
    ).toBe("1");
    expect(screen.getByText(/Rango completo de control.*Norte/)).toBeTruthy();
    single.unmount();

    const multi = renderCard(
      globalItems,
      branches,
      {},
      false,
      globalPendingItems,
      [1, 2],
    );
    const select = screen.getByRole("combobox", {
      name: "Sucursal del esperado",
    }) as HTMLSelectElement;
    expect(select.value).toBe("__multiple");
    expect(
      screen.getByRole("option", { name: "2 sucursales seleccionadas" }),
    ).toBeTruthy();
    expect(
      screen.getAllByText(/2 sucursales seleccionadas/).length,
    ).toBeGreaterThan(0);

    fireEvent.change(select, { target: { value: "2" } });
    expect(multi.onBranchSelectionChange).toHaveBeenLastCalledWith([2]);
  });

  it("shows an empty chart message when every visible unit is negative", () => {
    renderCard([
      { businessUnitId: 3, businessUnitName: "Merma", expectedCash: -50 },
    ]);

    expect(
      screen.getByText("Sin importes positivos para graficar"),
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

  it("toggles between all expected and pending expected", () => {
    renderCard(globalItems, branches, {
      from: new Date(2026, 9, 1),
      to: new Date(2026, 9, 14),
    });

    fireEvent.click(screen.getByRole("button", { name: "Ver solo pendiente" }));

    expect(
      screen.getByRole("button", { name: "Ver esperado del rango" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText(/Solo pendiente del rango/)).toBeTruthy();
    expect(screen.getByText("Pendiente")).toBeTruthy();
    expect(screen.getByText("$280.00")).toBeTruthy();
    expect(screen.getByText("$250.00")).toBeTruthy();
    expect(screen.getByText("$50.00")).toBeTruthy();
    expect(screen.getAllByText("83.3%").length).toBeGreaterThan(0);
    expect(screen.getAllByText("16.7%").length).toBeGreaterThan(0);

    fireEvent.click(
      screen.getByRole("button", { name: "Ver esperado del rango" }),
    );

    expect(screen.getByText("$550.00")).toBeTruthy();
    expect(screen.getByText("Total")).toBeTruthy();
  });

  it("uses the pending items passed by the shared filter", () => {
    renderCard(
      globalItems,
      branches,
      {
        from: new Date(2026, 9, 1),
        to: new Date(2026, 9, 14),
      },
      false,
      [
        { businessUnitId: 1, businessUnitName: "Pollo", expectedCash: 200 },
        { businessUnitId: 2, businessUnitName: "Huevo", expectedCash: 50 },
      ],
    );

    fireEvent.click(screen.getByRole("button", { name: "Ver solo pendiente" }));

    expect(screen.getByText(/Solo pendiente del rango/)).toBeTruthy();
    expect(screen.getByText("$250.00")).toBeTruthy();
    expect(screen.getByText("$200.00")).toBeTruthy();
    expect(screen.getByText("$50.00")).toBeTruthy();
  });

  it("shows the pending subtitle without a date range", () => {
    renderCard();

    fireEvent.click(screen.getByRole("button", { name: "Ver solo pendiente" }));

    expect(screen.getByText(/Solo pendiente del rango/)).toBeTruthy();
    expect(screen.getByText(/solo días sin recepción/)).toBeTruthy();
    expect(screen.getByText(/sin diferencias acumuladas/)).toBeTruthy();
  });

  it("shows the empty pending state for the range", () => {
    renderCard(
      globalItems,
      branches,
      { from: new Date(2026, 9, 1), to: new Date(2026, 9, 14) },
      false,
      [],
    );

    fireEvent.click(screen.getByRole("button", { name: "Ver solo pendiente" }));

    expect(
      screen.getByText("Sin pendiente por días en el rango seleccionado"),
    ).toBeTruthy();
  });

  it("keeps the card visible with a range even without data", () => {
    renderCard(
      [],
      [],
      {
        from: new Date(2026, 9, 1),
        to: new Date(2026, 9, 14),
      },
      false,
      [],
    );

    expect(
      screen.getByText("Sin esperado para el rango seleccionado"),
    ).toBeTruthy();
    expect(screen.getByText("Desde")).toBeTruthy();
  });

  it("labels a start-only range", () => {
    renderCard(globalItems, branches, { from: new Date(2026, 9, 1) });

    expect(screen.getByText(/Rango desde/)).toBeTruthy();
  });

  it("labels an end-only range", () => {
    renderCard(globalItems, branches, { to: new Date(2026, 9, 14) });

    expect(screen.getByText(/Rango hasta/)).toBeTruthy();
  });

  it("shows a loading indicator while refreshing the range", () => {
    renderCard(globalItems, branches, {}, true);

    expect(screen.getByTestId("expected-range-loading")).toBeTruthy();
  });

  it("renders nothing without data", () => {
    const { container } = render(
      <ExpectedByUnitCard
        asOf="2026-10-14"
        items={[]}
        pendingItems={[]}
        expectedFrom={null}
        expectedTo={null}
        onExpectedFromChange={() => {}}
        onExpectedToChange={() => {}}
      />,
    );

    expect(container.firstChild).toBeNull();
  });
});
