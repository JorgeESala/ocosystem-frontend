export interface FixtureClient {
  clientId: number | null;
  clientName: string;
  accountingEntityId: number | null;
  saldoTotal: number;
  cedisBalances: unknown[];
}

export interface FixtureTrip<TClient extends FixtureClient = FixtureClient> {
  tripId: number;
  departureDate: string;
  clients: TClient[];
}

export const hasCollectableDebt = (
  client: FixtureClient,
  knownEntityIds?: ReadonlySet<number>,
): boolean =>
  client.accountingEntityId != null &&
  (knownEntityIds == null || knownEntityIds.has(client.accountingEntityId)) &&
  client.saldoTotal > 0 &&
  client.cedisBalances.length > 0;

export const findSeededTrip = <TTrip extends FixtureTrip>(
  trips: TTrip[],
  tripId: number | null | undefined,
  knownEntityIds?: ReadonlySet<number>,
): TTrip | null => {
  if (tripId == null) return null;
  const trip = trips.find((candidate) => candidate.tripId === tripId);
  if (!trip) return null;
  return trip.clients.some((client) =>
    hasCollectableDebt(client, knownEntityIds),
  )
    ? trip
    : null;
};

export const findSeededClient = <TTrip extends FixtureTrip>(
  trip: TTrip,
  seed: { clientId?: number | null; clientName?: string | null },
  knownEntityIds?: ReadonlySet<number>,
): TTrip["clients"][number] | null => {
  const matches = (client: FixtureClient) =>
    hasCollectableDebt(client, knownEntityIds);
  const byId =
    seed.clientId != null
      ? trip.clients.find(
          (client) => client.clientId === seed.clientId && matches(client),
        )
      : undefined;
  if (byId) return byId;

  const byName =
    seed.clientName != null && seed.clientName !== ""
      ? trip.clients.find(
          (client) => client.clientName === seed.clientName && matches(client),
        )
      : undefined;
  if (byName) return byName;

  return trip.clients.find(matches) ?? null;
};

export const pickCollectableTrip = <TTrip extends FixtureTrip>(
  trips: TTrip[],
  sameMonth: string,
  knownEntityIds?: ReadonlySet<number>,
): TTrip | null =>
  trips
    .filter(
      (trip) =>
        trip.departureDate.slice(0, 7) === sameMonth &&
        trip.clients.some((client) =>
          hasCollectableDebt(client, knownEntityIds),
        ),
    )
    .sort(
      (left, right) =>
        right.departureDate.localeCompare(left.departureDate) ||
        right.clients.length - left.clients.length,
    )[0] ?? null;
