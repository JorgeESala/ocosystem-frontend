import type { Page, Request } from "@playwright/test";

const RELEVANT_ERROR_PATHS = [
  "/api/read/accounts-payable/collections/trips",
  "/api/read/accounts-payable/open",
  "/api/accounting/payments/recent",
  "/api/v1/egg-cash-flow/collections/availability",
  "/api/v1/routes",
  "/api/accounting/payments/same-day",
  "/api/accounting/payments/fifo",
  "/api/accounting/payments/bulk-fifo",
  "/api/v1/clients",
];

export const isRelevantCobranzaError = (url: string) =>
  RELEVANT_ERROR_PATHS.some((path) => url.includes(path));

export function watchCobranzaReads(page: Page) {
  const errors: string[] = [];
  const pendingReads = new Set<Request>();

  page.on("request", (request) => {
    if (isRelevantCobranzaError(request.url())) {
      pendingReads.add(request);
    }
  });
  page.on("response", (response) => {
    if (response.status() < 500) return;
    if (isRelevantCobranzaError(response.url())) {
      errors.push(`${response.status()} ${response.url()}`);
    } else {
      console.warn(
        `[cobranza-smoke] error transitorio en consulta secundaria: ${response.status()} ${response.url()}`,
      );
    }
  });
  page.on("requestfinished", (request) => pendingReads.delete(request));
  page.on("requestfailed", (request) => {
    pendingReads.delete(request);
    if (isRelevantCobranzaError(request.url())) {
      errors.push(
        `Fallo de red ${request.failure()?.errorText ?? "desconocido"}: ${request.url()}`,
      );
    }
  });

  return { errors, pendingReads };
}

export async function waitForCobranzaReads(
  pendingReads: Set<Request>,
  timeoutMs = 20_000,
): Promise<void> {
  const deadline = Date.now() + timeoutMs;

  while (pendingReads.size > 0) {
    if (Date.now() >= deadline) {
      const urls = Array.from(pendingReads, (request) => request.url()).join(
        ", ",
      );
      throw new Error(`Lecturas de Cobranza sin terminar: ${urls}`);
    }

    await new Promise<void>((resolve) => setTimeout(resolve, 50));
  }
}
