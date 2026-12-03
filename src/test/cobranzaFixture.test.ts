import { describe, expect, it } from "vitest";
import {
  findSeededClient,
  findSeededTrip,
  hasCollectableDebt,
  pickCollectableTrip,
  type FixtureClient,
  type FixtureTrip,
} from "./cobranzaFixture";

const makeClient = (overrides: Partial<FixtureClient> = {}): FixtureClient => ({
  clientId: 10,
  clientName: "E2E Cobranza",
  accountingEntityId: 100,
  saldoTotal: 50,
  cedisBalances: [{ creditorId: 1, creditorName: "CEDIS", balance: 50 }],
  ...overrides,
});

const makeTrip = (
  tripId: number,
  departureDate: string,
  clients: FixtureClient[] = [makeClient()],
): FixtureTrip => ({
  tripId,
  departureDate,
  clients,
});

describe("hasCollectableDebt", () => {
  it("acepta un cliente con entidad, deuda y saldo de CEDIS", () => {
    expect(hasCollectableDebt(makeClient())).toBe(true);
  });

  it("rechaza un cliente sin entidad contable", () => {
    expect(hasCollectableDebt(makeClient({ accountingEntityId: null }))).toBe(
      false,
    );
  });

  it("rechaza un cliente sin deuda", () => {
    expect(hasCollectableDebt(makeClient({ saldoTotal: 0 }))).toBe(false);
  });

  it("rechaza un cliente sin saldos de CEDIS", () => {
    expect(hasCollectableDebt(makeClient({ cedisBalances: [] }))).toBe(false);
  });

  it("respeta la lista de entidades conocidas", () => {
    expect(hasCollectableDebt(makeClient(), new Set([999]))).toBe(false);
    expect(hasCollectableDebt(makeClient(), new Set([100]))).toBe(true);
  });

  it("rechaza cualquier cliente con una lista de entidades vacía", () => {
    expect(hasCollectableDebt(makeClient(), new Set())).toBe(false);
  });
});

describe("findSeededTrip", () => {
  it("encuentra el despacho preparado por su identificador", () => {
    const seeded = makeTrip(7, "2026-12-02");
    expect(findSeededTrip([makeTrip(6, "2026-12-01"), seeded], 7)).toBe(seeded);
  });

  it("no encuentra nada sin identificador", () => {
    expect(findSeededTrip([makeTrip(7, "2026-12-02")], null)).toBeNull();
    expect(findSeededTrip([makeTrip(7, "2026-12-02")], undefined)).toBeNull();
  });

  it("no encuentra un identificador desconocido", () => {
    expect(findSeededTrip([makeTrip(7, "2026-12-02")], 8)).toBeNull();
  });

  it("ignora un despacho sin deuda cobrable", () => {
    const empty = makeTrip(7, "2026-12-02", [makeClient({ saldoTotal: 0 })]);
    expect(findSeededTrip([empty], 7)).toBeNull();
  });

  it("respeta la lista de entidades conocidas", () => {
    const seeded = makeTrip(7, "2026-12-02");
    expect(findSeededTrip([seeded], 7, new Set([999]))).toBeNull();
  });

  it("ignora un despacho sin clientes", () => {
    expect(findSeededTrip([makeTrip(7, "2026-12-02", [])], 7)).toBeNull();
  });
});

describe("findSeededClient", () => {
  it("prefiere el cliente por identificador", () => {
    const target = makeClient({ clientId: 11, clientName: "Otro" });
    const trip = makeTrip(1, "2026-12-02", [makeClient(), target]);
    expect(findSeededClient(trip, { clientId: 11 })).toBe(target);
  });

  it("usa el nombre cuando no hay identificador", () => {
    const target = makeClient({ clientId: 11, clientName: "Otro" });
    const trip = makeTrip(1, "2026-12-02", [makeClient(), target]);
    expect(findSeededClient(trip, { clientName: "Otro" })).toBe(target);
  });

  it("cae al primer cliente con deuda cobrable", () => {
    const trip = makeTrip(1, "2026-12-02", [
      makeClient({ saldoTotal: 0 }),
      makeClient({ clientId: 11, clientName: "Otro" }),
    ]);
    expect(findSeededClient(trip, {})?.clientId).toBe(11);
  });

  it("no devuelve un cliente sin deuda cobrable", () => {
    const trip = makeTrip(1, "2026-12-02", [makeClient({ cedisBalances: [] })]);
    expect(findSeededClient(trip, {})).toBeNull();
  });

  it("respeta la lista de entidades conocidas", () => {
    const trip = makeTrip(1, "2026-12-02");
    expect(findSeededClient(trip, {}, new Set([999]))).toBeNull();
  });
});

describe("pickCollectableTrip", () => {
  it("elige el despacho más reciente del mes con deuda cobrable", () => {
    const older = makeTrip(1, "2026-12-01");
    const newer = makeTrip(2, "2026-12-02");
    expect(pickCollectableTrip([older, newer], "2026-12")).toBe(newer);
  });

  it("ignora despachos de otros meses", () => {
    expect(
      pickCollectableTrip([makeTrip(1, "2026-11-30")], "2026-12"),
    ).toBeNull();
  });

  it("mantiene el orden original cuando hay empate", () => {
    const first = makeTrip(1, "2026-12-02");
    const second = makeTrip(2, "2026-12-02");
    expect(pickCollectableTrip([first, second], "2026-12")).toBe(first);
  });

  it("ignora despachos sin deuda cobrable", () => {
    const withoutCedis = makeTrip(1, "2026-12-02", [
      makeClient({ cedisBalances: [] }),
    ]);
    expect(pickCollectableTrip([withoutCedis], "2026-12")).toBeNull();
  });

  it("respeta la lista de entidades conocidas", () => {
    expect(
      pickCollectableTrip(
        [makeTrip(1, "2026-12-02")],
        "2026-12",
        new Set([999]),
      ),
    ).toBeNull();
  });
});
