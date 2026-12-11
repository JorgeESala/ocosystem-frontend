import { test, expect, type Page } from "@playwright/test";

const branches = [
  { id: 1, name: "Norte" },
  { id: 2, name: "Sur" },
];

const pendingTask = (taskId: string) => ({
  taskId,
  label: taskId,
  status: "EMPTY",
  detail: "",
  dueAt: null,
  evaluatedAt: "",
});

const dashboardDto = {
  startDate: "2026-09-01",
  endDate: "2026-09-07",
  previousStartDate: "2026-08-25",
  previousEndDate: "2026-08-31",
  summary: {
    totalSales: 0,
    previousTotalSales: null,
    chickenSales: 0,
    previousChickenSales: null,
    otherProductsSales: 0,
    previousOtherProductsSales: null,
    chickenCosts: 0,
    chickenProfit: 0,
    mermaLossQuantity: 0,
    trimmedBranches: 0,
  },
  coverage: {
    totalBranches: 2,
    branchesWithPosReport: 2,
    branchesWithChickenSales: 0,
  },
  branches: branches.map((branch) => ({
    branchId: branch.id,
    branchName: branch.name,
    totalSales: 0,
    previousTotalSales: null,
    chickenSales: 0,
    otherProductsSales: 0,
    chickenPosSales: 0,
    chickenComparableSales: 0,
    salesVariancePct: 0,
    quantityVariancePct: 0,
    chickenPosQuantity: 0,
    chickenBatchQuantity: 0,
    missingPosDates: [],
    posDays: 0,
    chickenDays: 0,
    mermaLossQuantity: 0,
    reconciliationStatus: "MATCH",
    chickenVariancePct: null,
    comparisonTrimmed: false,
    trimmedDays: 0,
  })),
  daily: [],
};

const dailyChecklist = {
  date: "2026-09-30",
  evaluatedAt: "2026-09-30T00:00:00",
  summary: {
    totalBranches: 2,
    branchesComplete: 0,
    branchesPartial: 2,
    branchesEmpty: 0,
  },
  branches: branches.map((branch) => ({
    branchId: branch.id,
    branchName: branch.name,
    tasks: [pendingTask("REGISTER_EXPENSES")],
  })),
};

const salesAnalyticsDto = {
  startDate: "2026-09-01",
  endDate: "2026-09-07",
  dailySales: [
    {
      date: "2026-09-01",
      chickenByBranch: { Norte: 130 },
      eggsByBranch: {},
      totalChicken: 130,
      totalEggs: 0,
    },
  ],
  weeklySummary: [],
  branchGrowth: [],
  summary: {
    totalChicken: 130,
    totalEggs: 0,
    chickenGrowth: 0,
    eggsGrowth: 0,
    avgDailyChicken: 130,
    avgDailyEggs: 0,
    daysInRange: 1,
  },
};

async function mockAuthenticatedApi(page: Page, allowedBusinesses: string[]) {
  await page.addInitScript((allowed) => {
    localStorage.setItem("token", "e2e-token");
    localStorage.setItem(
      "user",
      JSON.stringify({
        id: 1,
        name: "E2E",
        role: "admin",
        allowedBusinesses: allowed,
      }),
    );
  }, allowedBusinesses);

  const apiOrigin = new URL(process.env.VITE_API_URL ?? "http://localhost:8080")
    .origin;

  await page.route(`${apiOrigin}/api/**`, async (route) => {
    const url = route.request().url();
    if (/\/api\/branches(\?.*)?$/.test(url)) {
      await route.fulfill({ json: branches });
      return;
    }
    if (url.includes("/excluded-branches")) {
      await route.fulfill({ json: [] });
      return;
    }
    if (url.includes("/notifications/summary")) {
      await route.fulfill({ json: { unreadCount: 0, recent: [] } });
      return;
    }
    if (url.includes("/branches/sales-analytics")) {
      await route.fulfill({ json: salesAnalyticsDto });
      return;
    }
    if (url.includes("/reports/branches/dashboard")) {
      await route.fulfill({ json: dashboardDto });
      return;
    }
    if (url.includes("/branches/checklist")) {
      await route.fulfill({ json: dailyChecklist });
      return;
    }
    if (
      url.includes("/order-predictions") ||
      url.includes("/delivery-schedule")
    ) {
      await route.fulfill({ json: [] });
      return;
    }
    await route.fulfill({ json: {} });
  });
}

test.describe("@smoke", () => {
  test.describe.configure({ mode: "serial" });

  test("login page renders the credentials form", async ({ page }) => {
    await page.goto("/login");

    await expect(page).toHaveTitle(/ocosistema/i);
    await expect(
      page.getByRole("heading", { name: "Iniciar sesión" }),
    ).toBeVisible();
    await expect(page.getByLabel("Correo Electrónico")).toBeVisible();
    await expect(page.getByLabel("Contraseña")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Iniciar sesión" }),
    ).toBeVisible();
  });

  test("private route redirects unauthenticated users to login", async ({
    page,
  }) => {
    await page.goto("/business/sucursales");

    await expect(page).toHaveURL(/\/login$/);
  });

  test("authenticated home lists the allowed businesses", async ({ page }) => {
    await mockAuthenticatedApi(page, ["BRANCHES", "EGG"]);
    await page.goto("/");

    await expect(
      page.getByRole("heading", { name: "Unidades de negocio" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Sucursales/ }).first(),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Huevo/ }).first(),
    ).toBeVisible();
  });

  test("branches dashboard renders its shell and navigation", async ({
    page,
  }) => {
    await mockAuthenticatedApi(page, ["BRANCHES"]);
    await page.goto("/business/sucursales");

    await expect(page).toHaveURL(/\/business\/sucursales$/);
    await expect(
      page.getByRole("heading", { name: "Sucursales", level: 1 }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Planeación y desempeño" }),
    ).toBeVisible();
    await expect(
      page.locator('a[href="/business/sucursales/mis-tareas"]').first(),
    ).toBeVisible();
    await expect(
      page.locator('a[href="/business/sucursales/reports"]').first(),
    ).toBeVisible();
  });

  test("date presets update the visible range and the picker", async ({
    page,
  }) => {
    await mockAuthenticatedApi(page, ["BRANCHES"]);
    await page.goto("/business/sucursales");

    const controls = page.getByTestId("date-range-presets");
    const inputs = controls.getByRole("textbox");
    const now = new Date();
    const monthName = (offset: number) =>
      new Intl.DateTimeFormat("es-MX", { month: "long" }).format(
        new Date(now.getFullYear(), now.getMonth() + offset, 15),
      );

    await expect(controls.getByRole("button", { name: "7D" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await controls.getByRole("button", { name: "Mes pasado" }).click();

    await expect(
      controls.getByRole("button", { name: "Mes pasado" }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(inputs.nth(0)).toHaveValue(new RegExp(monthName(-1), "i"));
    await expect(inputs.nth(1)).toHaveValue(new RegExp(monthName(-1), "i"));
    await expect(controls.getByTestId("date-range-summary")).toContainText(
      "Mes pasado",
    );

    await controls.getByRole("button", { name: "Periodo anterior" }).click();

    await expect(inputs.nth(0)).toHaveValue(new RegExp(monthName(-2), "i"));
    await expect(inputs.nth(1)).toHaveValue(new RegExp(monthName(-2), "i"));
    await expect(
      controls.getByRole("button", { name: "Mes pasado" }),
    ).toHaveAttribute("aria-pressed", "false");

    await inputs.nth(0).click();
    await controls.getByRole("button", { name: "Limpiar" }).click();

    await expect(inputs.nth(0)).toHaveValue(new RegExp(monthName(-2), "i"));

    await controls.getByRole("button", { name: "Mes pasado" }).click();

    await expect(inputs.nth(0)).toHaveValue(new RegExp(monthName(-1), "i"));
    await expect(inputs.nth(1)).toHaveValue(new RegExp(monthName(-1), "i"));
  });

  test("comparativas uses the shared control and refreshes the sales view", async ({
    page,
  }) => {
    await mockAuthenticatedApi(page, ["BRANCHES"]);
    await page.goto("/business/sucursales/reports?tab=comparativas");

    const controls = page.getByTestId("date-range-presets");
    await expect(controls).toBeVisible();
    await expect(page.getByText("Total Pollo")).toBeVisible();

    const now = new Date();
    const previousStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const previousEnd = new Date(now.getFullYear(), now.getMonth(), 0);
    const iso = (date: Date) =>
      `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    const monthName = new Intl.DateTimeFormat("es-MX", {
      month: "long",
    }).format(previousStart);

    const requestPromise = page.waitForRequest(
      (request) =>
        request.url().includes("/branches/sales-analytics") &&
        request.url().includes("start="),
    );

    await controls.getByRole("button", { name: "Mes pasado" }).click();

    const request = await requestPromise;
    const requestUrl = new URL(request.url());
    expect(requestUrl.searchParams.get("start")).toBe(iso(previousStart));
    expect(requestUrl.searchParams.get("end")).toBe(iso(previousEnd));

    const inputs = controls.getByRole("textbox");
    await expect(inputs.nth(0)).toHaveValue(new RegExp(monthName, "i"));
    await expect(inputs.nth(1)).toHaveValue(new RegExp(monthName, "i"));
    await expect(controls.getByTestId("date-range-summary")).toContainText(
      "Mes pasado",
    );
  });
});
