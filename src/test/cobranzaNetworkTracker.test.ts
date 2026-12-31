import type { Page, Request, Response } from "@playwright/test";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  waitForCobranzaReads,
  watchCobranzaReads,
} from "./cobranzaNetworkTracker";

const makeTrackedPage = () => {
  const listeners = new Map<string, (event: unknown) => void>();
  const page = {
    on: vi.fn((event: string, listener: (event: unknown) => void) => {
      listeners.set(event, listener);
    }),
  } as unknown as Page;
  return { page, listeners };
};

const emit = (
  listeners: Map<string, (event: unknown) => void>,
  event: string,
  payload: unknown,
) => listeners.get(event)?.(payload);

const makeRequest = (url: string, errorText: string | null = null) =>
  ({
    url: () => url,
    failure: () => (errorText == null ? null : { errorText }),
  }) as Request;

const makeResponse = (url: string, status: number) =>
  ({
    url: () => url,
    status: () => status,
  }) as Response;

afterEach(() => {
  vi.restoreAllMocks();
});

describe("watchCobranzaReads", () => {
  it("reports failed requests to relevant Cobranza endpoints", () => {
    const { page, listeners } = makeTrackedPage();
    const { errors, pendingReads } = watchCobranzaReads(page);
    const url =
      "https://dev-api.test/api/read/accounts-payable/open?creditorEntityType=EGGCEDIS";
    const failedRequest = makeRequest(url, "net::ERR_CONNECTION_RESET");

    emit(listeners, "request", failedRequest);
    expect(pendingReads.size).toBe(1);
    emit(listeners, "requestfailed", failedRequest);

    expect(pendingReads.size).toBe(0);
    expect(errors).toEqual([`Fallo de red net::ERR_CONNECTION_RESET: ${url}`]);
  });

  it("clears successful relevant requests when they finish", () => {
    const { page, listeners } = makeTrackedPage();
    const { errors, pendingReads } = watchCobranzaReads(page);
    const request = makeRequest("https://dev-api.test/api/v1/routes");

    emit(listeners, "request", request);
    expect(pendingReads.size).toBe(1);
    emit(listeners, "requestfinished", request);

    expect(pendingReads.size).toBe(0);
    expect(errors).toEqual([]);
  });

  it("waits for pending relevant reads to finish before resolving", async () => {
    const { page, listeners } = makeTrackedPage();
    const { pendingReads } = watchCobranzaReads(page);
    const request = makeRequest("https://dev-api.test/api/v1/routes");
    emit(listeners, "request", request);

    let resolved = false;
    const waiting = waitForCobranzaReads(pendingReads, 1_000).then(() => {
      resolved = true;
    });

    await Promise.resolve();
    expect(resolved).toBe(false);
    emit(listeners, "requestfinished", request);
    await waiting;

    expect(resolved).toBe(true);
  });

  it("reports pending URLs when relevant reads do not finish in time", async () => {
    const { page, listeners } = makeTrackedPage();
    const { pendingReads } = watchCobranzaReads(page);
    const url = "https://dev-api.test/api/v1/routes";
    emit(listeners, "request", makeRequest(url));

    await expect(waitForCobranzaReads(pendingReads, 10)).rejects.toThrow(
      `Lecturas de Cobranza sin terminar: ${url}`,
    );
  });

  it("reports 5xx responses from relevant Cobranza endpoints", () => {
    const { page, listeners } = makeTrackedPage();
    const { errors } = watchCobranzaReads(page);
    const url = "https://dev-api.test/api/accounting/payments/recent?limit=20";

    emit(listeners, "response", makeResponse(url, 503));

    expect(errors).toEqual([`503 ${url}`]);
  });

  it("warns about 5xx responses from secondary endpoints without failing", () => {
    const { page, listeners } = makeTrackedPage();
    const { errors } = watchCobranzaReads(page);
    const url = "https://dev-api.test/api/reports/summary";
    const warning = vi.spyOn(console, "warn").mockImplementation(() => {});

    emit(listeners, "response", makeResponse(url, 503));

    expect(errors).toEqual([]);
    expect(warning).toHaveBeenCalledWith(
      `[cobranza-smoke] error transitorio en consulta secundaria: 503 ${url}`,
    );
  });

  it("reports a fallback message when a failed request has no error text", () => {
    const { page, listeners } = makeTrackedPage();
    const { errors } = watchCobranzaReads(page);
    const url = "https://dev-api.test/api/v1/routes";

    emit(listeners, "requestfailed", makeRequest(url));

    expect(errors).toEqual([`Fallo de red desconocido: ${url}`]);
  });
});
