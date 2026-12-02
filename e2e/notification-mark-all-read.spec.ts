import {
  expect,
  request as playwrightRequest,
  test,
  type APIRequestContext,
} from "@playwright/test";
import { assertDevEnvironment } from "../src/test/e2eEnvironment";

const API_URL = (process.env.E2E_API_URL ?? "").replace(/\/$/, "");
const EMAIL = process.env.E2E_USER_EMAIL ?? process.env.TEST_EMAIL;
const PASSWORD = process.env.E2E_USER_PASSWORD ?? process.env.TEST_PASSWORD;
const ENVIRONMENT = process.env.E2E_ENVIRONMENT;
const APP_URL =
  process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:5173";

interface AuthState {
  token: string;
  user: unknown;
}

let api: APIRequestContext;
let auth: AuthState;

test.skip(
  !API_URL || !EMAIL || !PASSWORD || process.env.E2E_ALLOW_WRITES !== "true",
  "Real-API notification E2E requires E2E_ALLOW_WRITES=true and credentials",
);

test.describe("Notification mark-all-as-read persistence", () => {
  test.beforeAll(async () => {
    assertDevEnvironment({
      environment: ENVIRONMENT,
      appUrl: APP_URL,
      apiUrl: API_URL,
      allowedApiHost: process.env.E2E_ALLOWED_API_HOST,
    });
    api = await playwrightRequest.newContext({ baseURL: API_URL });
    const response = await api.post("/auth/login", {
      data: { email: EMAIL, password: PASSWORD },
    });
    expect(response.ok()).toBeTruthy();
    auth = (await response.json()) as AuthState;
  });

  test.afterAll(async () => {
    await api?.dispose();
  });

  test("marking all as read should persist after page reload", async ({
    page,
  }) => {
    test.setTimeout(120000);

    await page.addInitScript(
      ({ token, user }) => {
        localStorage.setItem("token", token);
        localStorage.setItem("user", JSON.stringify(user));
      },
      auth,
    );

    await page.goto("/business/sucursales");

    const bellButton = page
      .locator("aside button")
      .filter({ has: page.locator("svg.h-5") });
    await expect(bellButton).toBeVisible({ timeout: 10000 });

    const unreadBadge = bellButton.locator(".bg-red-500");
    const hasBadge = await unreadBadge.isVisible().catch(() => false);

    if (!hasBadge) {
      const token = await page.evaluate(() => localStorage.getItem("token"));
      const headers = {
        Authorization: `Bearer ${token}`,
        "X-Business-Code": "branches",
      };
      const branchesRes = await page.request.get(`${API_URL}/api/v1/branches`, {
        headers,
      });
      const branches = await branchesRes.json();
      const branchIds = Array.isArray(branches)
        ? branches.map((branch) => branch.id)
        : [];

      if (branchIds.length > 0) {
        const checkResponse = await page.request.post(
          `${API_URL}/api/v1/notifications/check?branchIds=${branchIds.join(",")}`,
          { headers },
        );
        if (!checkResponse.ok()) {
          throw new Error(
            `Notification check failed with status ${checkResponse.status()}`,
          );
        }
        await page.reload({ waitUntil: "domcontentloaded" });
        await expect(bellButton).toBeVisible({ timeout: 10000 });
      }
    }

    if (!(await unreadBadge.isVisible().catch(() => false))) {
      test.skip(
        true,
        "No unread notifications could be generated for the test branches",
      );
    }

    await page
      .waitForResponse((res) => res.url().includes("/notifications/check"), {
        timeout: 15000,
      })
      .catch(() => {});

    await page.waitForTimeout(3000);

    await bellButton.click();

    const dropdown = page.locator("div.fixed.z-\\[9999\\]");
    await expect(dropdown).toBeVisible({ timeout: 5000 });

    const markAllBtn = dropdown.getByText(/Marcar todo/);
    await expect(markAllBtn).toBeVisible({ timeout: 5000 });

    const readAllResponse = page.waitForResponse(
      (res) =>
        res.url().includes("/notifications/read-all") && res.status() === 200,
      { timeout: 10000 },
    );
    await markAllBtn.click();
    await readAllResponse;

    await page.waitForTimeout(2000);

    await page
      .waitForResponse((res) => res.url().includes("/notifications/summary"), {
        timeout: 10000,
      })
      .catch(() => {});

    await expect(unreadBadge).toBeHidden({ timeout: 15000 });

    await page.reload({ waitUntil: "domcontentloaded" });

    await expect(bellButton).toBeVisible({ timeout: 10000 });

    await page
      .waitForResponse((res) => res.url().includes("/notifications/check"), {
        timeout: 15000,
      })
      .catch(() => {});

    await page
      .waitForResponse((res) => res.url().includes("/notifications/summary"), {
        timeout: 10000,
      })
      .catch(() => {});

    await page.waitForTimeout(3000);

    const badgeAfterReload = bellButton.locator(".bg-red-500");
    const badgeVisible = await badgeAfterReload.isVisible().catch(() => false);
    expect(badgeVisible).toBe(false);
  });
});
