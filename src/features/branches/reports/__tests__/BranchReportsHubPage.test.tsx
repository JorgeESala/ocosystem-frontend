import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import BranchReportsHubPage from "../pages/BranchReportsHubPage";

vi.mock("../pages/BranchReportsPage", () => ({
  default: () => <div data-testid="resumen-page" />,
}));

vi.mock("@/components/ComparisonGraphs", () => ({
  default: () => <div data-testid="comparativas-page" />,
}));

vi.mock(
  "@/features/branches/report-reader/pages/UploadSalesReportPage",
  () => ({
    UploadSalesReportPage: () => <div data-testid="importar-page" />,
  }),
);

const LocationProbe = () => {
  const location = useLocation();
  return <div data-testid="location-search">{location.search}</div>;
};

const renderHub = (entry = "/business/sucursales/reports") =>
  render(
    <MemoryRouter initialEntries={[entry]}>
      <BranchReportsHubPage />
      <LocationProbe />
    </MemoryRouter>,
  );

describe("BranchReportsHubPage", () => {
  it("shows Resumen by default and no longer offers Dinero recibido", () => {
    renderHub();

    expect(screen.getByTestId("resumen-page")).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Dinero recibido" }),
    ).toBeNull();
  });

  it("switches tabs and preserves existing scope params", () => {
    renderHub(
      "/business/sucursales/reports?branches=1&start=2026-12-01&end=2026-12-07",
    );

    fireEvent.click(screen.getByRole("button", { name: "Comparativas" }));
    expect(screen.getByTestId("comparativas-page")).toBeTruthy();
    const search = screen.getByTestId("location-search").textContent ?? "";
    expect(search).toContain("tab=comparativas");
    expect(search).toContain("branches=1");
    expect(search).toContain("start=2026-12-01");

    fireEvent.click(screen.getByRole("button", { name: "Importar" }));
    expect(screen.getByTestId("importar-page")).toBeTruthy();
    expect(screen.getByTestId("location-search").textContent).toContain(
      "tab=importar",
    );

    fireEvent.click(screen.getByRole("button", { name: "Resumen" }));
    expect(screen.getByTestId("resumen-page")).toBeTruthy();
    expect(screen.getByTestId("location-search").textContent).not.toContain(
      "tab=importar",
    );
  });
});
