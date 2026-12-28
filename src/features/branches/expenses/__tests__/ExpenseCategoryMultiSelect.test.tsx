import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ExpenseCategoryMultiSelect from "../components/ExpenseCategoryMultiSelect";
import type { ExpenseCategoryDTO } from "../types";

const categories: ExpenseCategoryDTO[] = [
  {
    id: 10,
    name: "Servicios",
    sortOrder: 20,
    active: true,
    selectable: false,
  },
  {
    id: 11,
    name: "Luz",
    parentId: 10,
    parentName: "Servicios",
    sortOrder: 20,
    active: true,
    selectable: true,
  },
  {
    id: 21,
    name: "Remodelación y obra",
    sortOrder: 60,
    active: true,
    selectable: false,
  },
  {
    id: 22,
    name: "Materiales de obra",
    parentId: 21,
    parentName: "Remodelación y obra",
    sortOrder: 10,
    active: true,
    selectable: true,
  },
  {
    id: 23,
    name: "Mano de obra",
    parentId: 21,
    parentName: "Remodelación y obra",
    sortOrder: 20,
    active: true,
    selectable: true,
  },
  {
    id: 30,
    name: "Inactiva",
    parentId: 10,
    parentName: "Servicios",
    sortOrder: 30,
    active: false,
    selectable: true,
  },
];

function Controlled({ initial = [] }: { initial?: number[] }) {
  const [selected, setSelected] = useState<number[]>(initial);
  return (
    <ExpenseCategoryMultiSelect
      categories={categories}
      selected={selected}
      onChange={setSelected}
    />
  );
}

const open = () => {
  fireEvent.click(
    screen.getByRole("button", { name: "Tipo de gasto: Todos los tipos" }),
  );
};

describe("ExpenseCategoryMultiSelect", () => {
  it("shows grouped selectable categories when opened", () => {
    render(<Controlled />);

    expect(screen.getByText("Todos los tipos")).toBeTruthy();
    open();

    expect(screen.getByText("Servicios")).toBeTruthy();
    expect(screen.getByText("Remodelación y obra")).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: "Luz" })).toBeTruthy();
    expect(
      screen.getByRole("checkbox", { name: "Materiales de obra" }),
    ).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: "Mano de obra" })).toBeTruthy();
    expect(screen.queryByRole("checkbox", { name: "Inactiva" })).toBeNull();
    expect(screen.queryByRole("checkbox", { name: "Servicios" })).toBeNull();
  });

  it("toggles a category and updates the trigger summary", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <ExpenseCategoryMultiSelect
        categories={categories}
        selected={[]}
        onChange={onChange}
      />,
    );

    open();
    fireEvent.click(screen.getByRole("checkbox", { name: "Luz" }));
    expect(onChange).toHaveBeenLastCalledWith([11]);

    rerender(
      <ExpenseCategoryMultiSelect
        categories={categories}
        selected={[11]}
        onChange={onChange}
      />,
    );
    expect(
      screen.getByRole("button", { name: "Tipo de gasto: Luz" }),
    ).toHaveTextContent("Luz");

    fireEvent.click(screen.getByRole("checkbox", { name: "Luz" }));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it("summarizes multiple selected categories", () => {
    render(<Controlled initial={[11, 22]} />);

    expect(
      screen.getByRole("button", {
        name: "Tipo de gasto: 2 tipos seleccionados",
      }),
    ).toHaveTextContent("2 tipos seleccionados");
  });

  it("selects all selectable categories and clears them", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <ExpenseCategoryMultiSelect
        categories={categories}
        selected={[]}
        onChange={onChange}
      />,
    );

    open();
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Seleccionar todos" }),
    );
    expect(onChange).toHaveBeenLastCalledWith([11, 22, 23]);

    rerender(
      <ExpenseCategoryMultiSelect
        categories={categories}
        selected={[11, 22, 23]}
        onChange={onChange}
      />,
    );
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Seleccionar todos" }),
    );
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it("counts selected ids that are not in the selectable catalog", () => {
    render(<Controlled initial={[99]} />);

    expect(
      screen.getByRole("button", {
        name: "Tipo de gasto: 1 tipo seleccionado",
      }),
    ).toHaveTextContent("1 tipo seleccionado");
    fireEvent.click(
      screen.getByRole("button", {
        name: "Tipo de gasto: 1 tipo seleccionado",
      }),
    );
    const selectAll = screen.getByRole("checkbox", {
      name: "Seleccionar todos",
    }) as HTMLInputElement;
    expect(selectAll.checked).toBe(false);
  });
});
