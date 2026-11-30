const DEV_APP_HOSTS = new Set([
  "dev-ocosur.netlify.app",
  "localhost",
  "127.0.0.1",
]);

export interface DevEnvironmentInput {
  environment?: string;
  appUrl: string;
  apiUrl: string;
  allowedApiHost?: string;
}

export function assertDevEnvironment({
  environment,
  appUrl,
  apiUrl,
  allowedApiHost,
}: DevEnvironmentInput): void {
  if (environment !== "dev") {
    throw new Error("E2E_ENVIRONMENT must be 'dev'");
  }
  if (!appUrl || !apiUrl) {
    throw new Error("E2E_APP_URL and E2E_API_URL are required");
  }
  if (!allowedApiHost) {
    throw new Error("E2E_ALLOWED_API_HOST is required");
  }

  const appHost = new URL(appUrl).hostname;
  if (!DEV_APP_HOSTS.has(appHost)) {
    throw new Error(`Refusing to run real-API E2E against app host ${appHost}`);
  }

  const apiHost = new URL(apiUrl).hostname;
  if (apiHost !== allowedApiHost) {
    throw new Error(
      `E2E_API_URL host ${apiHost} does not match E2E_ALLOWED_API_HOST`,
    );
  }
}
