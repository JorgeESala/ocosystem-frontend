import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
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
      ],
    },
    {
      branchId: 2,
      branchName: "Sur",
      expectedByBusinessUnit: [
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
  ] as never;

  it("shows positive units and negative units in the legend", () => {
    render(
      <ExpectedByUnitCard
        asOf="2026-10-14"
        items={[
          { businessUnitId: 1, businessUnitName: "Pollo", expectedCash: 300 },
          { businessUnitId: 2, businessUnitName: "Huevo", expectedCash: 100 },
          { businessUnitId: 3, businessUnitName: "Merma", expectedCash: -50 },
        ]}
        branches={branches}
      />,
    );

    expect(screen.getByText("Esperado por unidad de negocio")).toBeTruthy();
    expect(screen.getByText("Pollo")).toBeTruthy();
    expect(screen.getByText("Huevo")).toBeTruthy();
    expect(screen.getByText("Merma")).toBeTruthy();
    expect(screen.getAllByText("Negativo").length).toBeGreaterThan(0);
    expect(screen.getByText(/no se grafican/)).toBeTruthy();
    expect(screen.getByText("Por sucursal")).toBeTruthy();
    expect(screen.getAllByText("Norte").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Sur").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Centro").length).toBeGreaterThan(0);
    expect(screen.getByText("Pollo 100%")).toBeTruthy();
    expect(screen.getByText("Huevo 100%")).toBeTruthy();
  });

  it("hides the branch list when only one branch is visible", () => {
    render(
      <ExpectedByUnitCard
        asOf="2026-10-14"
        items={[
          { businessUnitId: 1, businessUnitName: "Pollo", expectedCash: 300 },
        ]}
        branches={[branches[0]] as never}
      />,
    );

    expect(screen.queryByText("Por sucursal")).toBeNull();
  });

  it("renders nothing without data", () => {
    const { container } = render(
      <ExpectedByUnitCard asOf="2026-10-14" items={[]} />,
    );

    expect(container.firstChild).toBeNull();
  });
});
