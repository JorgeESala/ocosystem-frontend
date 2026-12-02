import { describe, expect, it } from "vitest";
import { assertDevEnvironment } from "./e2eEnvironment";

const allowedApiHost = "ocosystem-backend-production-0592.up.railway.app";
const devAppUrl = "https://dev-ocosur.netlify.app";
const devApiUrl = `https://${allowedApiHost}`;

describe("assertDevEnvironment", () => {
  it("accepts the dev app and the allowed API host", () => {
    expect(() =>
      assertDevEnvironment({
        environment: "dev",
        appUrl: devAppUrl,
        apiUrl: devApiUrl,
        allowedApiHost,
      }),
    ).not.toThrow();
  });

  it("accepts localhost for local runs", () => {
    expect(() =>
      assertDevEnvironment({
        environment: "dev",
        appUrl: "http://localhost:5173",
        apiUrl: "http://localhost:8080",
        allowedApiHost: "localhost",
      }),
    ).not.toThrow();
  });

  it("rejects a non-dev environment", () => {
    expect(() =>
      assertDevEnvironment({
        environment: "prod",
        appUrl: devAppUrl,
        apiUrl: devApiUrl,
        allowedApiHost,
      }),
    ).toThrow("E2E_ENVIRONMENT must be 'dev'");
  });

  it("rejects the production app host", () => {
    expect(() =>
      assertDevEnvironment({
        environment: "dev",
        appUrl: "https://ocosur.netlify.app",
        apiUrl: devApiUrl,
        allowedApiHost,
      }),
    ).toThrow("Refusing to run real-API E2E against app host");
  });

  it("rejects an API host outside the allowlist", () => {
    expect(() =>
      assertDevEnvironment({
        environment: "dev",
        appUrl: devAppUrl,
        apiUrl: "https://example.com",
        allowedApiHost,
      }),
    ).toThrow("does not match E2E_ALLOWED_API_HOST");
  });

  it("rejects a missing API allowlist", () => {
    expect(() =>
      assertDevEnvironment({
        environment: "dev",
        appUrl: devAppUrl,
        apiUrl: devApiUrl,
      }),
    ).toThrow("E2E_ALLOWED_API_HOST is required");
  });
});
