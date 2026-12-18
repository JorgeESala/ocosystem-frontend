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

vi.mock("../pages/ReceivedMoneyReportPage", () => ({
  default: () => <div data-testid="dinero-recibido-page" />,
}));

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
  it("opens the dinero recibido tab from the URL", () => {
    renderHub("/business/sucursales/reports?tab=dinero-recibido");

    expect(screen.getByTestId("dinero-recibido-page")).toBeTruthy();
    expect(screen.queryByTestId("resumen-page")).toBeNull();
  });

  it("switches to dinero recibido and preserves scope params", () => {
    renderHub(
      "/business/sucursales/reports?branches=1&start=2026-12-01&end=2026-12-07",
    );

    expect(screen.getByTestId("resumen-page")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Dinero recibido" }));

    expect(screen.getByTestId("dinero-recibido-page")).toBeTruthy();
    let search = screen.getByTestId("location-search").textContent ?? "";
    expect(search).toContain("tab=dinero-recibido");
    expect(search).toContain("branches=1");
    expect(search).toContain("start=2026-12-01");

    fireEvent.click(screen.getByRole("button", { name: "Comparativas" }));
    search = screen.getByTestId("location-search").textContent ?? "";
    expect(screen.getByTestId("comparativas-page")).toBeTruthy();
    expect(search).toContain("tab=comparativas");
    expect(search).not.toContain("tab=dinero-recibido");

    fireEvent.click(screen.getByRole("button", { name: "Importar" }));
    expect(screen.getByTestId("importar-page")).toBeTruthy();
  });
});
