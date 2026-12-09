import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import ExpectedByUnitCard from "../components/ExpectedByUnitCard";

vi.mock("recharts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("recharts")>();
  const { MockResponsiveContainer } = await import("@/test/rechartsMock");
  return { ...actual, ResponsiveContainer: MockResponsiveContainer };
});

describe("ExpectedByUnitCard", () => {
  it("shows positive units and negative units in the legend", () => {
    render(
      <ExpectedByUnitCard
        asOf="2026-10-14"
        items={[
          { businessUnitId: 1, businessUnitName: "Pollo", expectedCash: 300 },
          { businessUnitId: 2, businessUnitName: "Huevo", expectedCash: 100 },
          { businessUnitId: 3, businessUnitName: "Merma", expectedCash: -50 },
        ]}
      />,
    );

    expect(screen.getByText("Esperado por unidad de negocio")).toBeTruthy();
    expect(screen.getByText("Pollo")).toBeTruthy();
    expect(screen.getByText("Huevo")).toBeTruthy();
    expect(screen.getByText("Merma")).toBeTruthy();
    expect(screen.getByText("Negativo")).toBeTruthy();
    expect(screen.getByText(/no se grafican/)).toBeTruthy();
  });

  it("renders nothing without data", () => {
    const { container } = render(
      <ExpectedByUnitCard asOf="2026-10-14" items={[]} />,
    );

    expect(container.firstChild).toBeNull();
  });
});
