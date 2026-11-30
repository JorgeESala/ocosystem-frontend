import { defineConfig, devices } from "@playwright/test";

const APP_URL = "http://localhost:5174";
const API_URL = "http://localhost:8080";

process.env.VITE_API_URL = API_URL;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  grep: /@smoke/,
  use: {
    baseURL: APP_URL,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "npm run dev -- --port 5174 --strictPort",
    url: APP_URL,
    reuseExistingServer: false,
    timeout: 120000,
    env: {
      ...process.env,
      VITE_API_URL: API_URL,
    },
  },
});
