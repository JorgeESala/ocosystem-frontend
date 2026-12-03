import { appendFileSync } from "node:fs";

const API_URL = (process.env.E2E_API_URL ?? "").replace(/\/$/, "");
const APP_URL = process.env.PLAYWRIGHT_BASE_URL ?? "";
const ALLOWED_API_HOST = process.env.E2E_ALLOWED_API_HOST ?? "";
const EMAIL = process.env.E2E_USER_EMAIL;
const PASSWORD = process.env.E2E_USER_PASSWORD;
const ENVIRONMENT = process.env.E2E_ENVIRONMENT;
const ENABLED = process.env.E2E_SEED_ENABLED === "true";
const CLIENT_NAME = process.env.E2E_SEED_CLIENT_NAME ?? "E2E Cobranza";
const BUSINESS_CODE = "egg";
const DEV_APP_HOSTS = new Set([
  "dev-ocosur.netlify.app",
  "localhost",
  "127.0.0.1",
]);
const RETRY_ATTEMPTS = 15;
const RETRY_DELAY_MS = 1000;

const fail = (message) => {
  console.error(`seed: ${message}`);
  process.exit(1);
};

const guard = () => {
  if (!ENABLED) fail("E2E_SEED_ENABLED must be 'true'");
  if (ENVIRONMENT !== "dev") fail("E2E_ENVIRONMENT must be 'dev'");
  if (!API_URL || !EMAIL || !PASSWORD) {
    fail("E2E_API_URL and the E2E credentials are required");
  }
  if (!APP_URL) fail("PLAYWRIGHT_BASE_URL is required");
  if (!ALLOWED_API_HOST) fail("E2E_ALLOWED_API_HOST is required");

  const appHost = new URL(APP_URL).hostname;
  if (!DEV_APP_HOSTS.has(appHost)) {
    fail(`refusing to seed the app host ${appHost}`);
  }

  const apiHost = new URL(API_URL).hostname;
  if (apiHost !== ALLOWED_API_HOST) {
    fail(`E2E_API_URL host ${apiHost} does not match E2E_ALLOWED_API_HOST`);
  }
};

const toIsoDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const request = async (path, { method = "GET", token, body } = {}) => {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      "X-Business-Code": BUSINESS_CODE,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`${method} ${path} -> ${response.status} ${text}`);
  }

  return response.status === 204 ? null : response.json();
};

const collectable = (client) =>
  client.accountingEntityId != null &&
  client.saldoTotal > 0 &&
  client.cedisBalances.length > 0;

const findClientTrips = async (token, client, from, to) => {
  const trips = await request(
    `/api/read/accounts-payable/collections/trips?from=${from}&to=${to}`,
    { token },
  );
  return trips.filter((trip) =>
    trip.clients.some(
      (candidate) => candidate.accountingEntityId === client.accountingEntityId,
    ),
  );
};

const collectableFixture = (trips, client) => {
  for (const trip of trips) {
    const match = trip.clients.find(
      (candidate) =>
        candidate.accountingEntityId === client.accountingEntityId &&
        collectable(candidate),
    );
    if (match) {
      return { trip, client: match };
    }
  }

  return null;
};

const exportVariables = ({ trip, client }) => {
  const lines = [
    `E2E_SEED_TRIP_ID=${trip.tripId}`,
    `E2E_SEED_CLIENT_ID=${client.clientId ?? ""}`,
    `E2E_SEED_CLIENT_NAME=${client.clientName}`,
  ];

  if (process.env.GITHUB_ENV) {
    appendFileSync(process.env.GITHUB_ENV, `${lines.join("\n")}\n`);
  }

  console.log(lines.join("\n"));
};

const sleep = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

const pickBatch = async (token) => {
  const batches = await request("/api/v1/batches", { token });
  const candidates = batches
    .filter(
      (batch) => batch.type === "EGG" && Number(batch.remainingQuantity) >= 30,
    )
    .sort(
      (left, right) =>
        Number(right.remainingQuantity) - Number(left.remainingQuantity),
    );

  if (candidates.length === 0) {
    fail("no EGG batch with at least 30 pieces available");
  }

  return candidates[0];
};

const main = async () => {
  guard();

  const today = new Date();
  const todayIso = toIsoDate(today);
  const monthStart = toIsoDate(
    new Date(today.getFullYear(), today.getMonth(), 1),
  );

  const auth = await request("/auth/login", {
    method: "POST",
    body: { email: EMAIL, password: PASSWORD },
  });
  const token = auth.token;

  const clients = await request("/api/v1/clients?includeInactive=true", {
    token,
  });
  let client = clients.find(
    (candidate) =>
      candidate.name === CLIENT_NAME || candidate.businessName === CLIENT_NAME,
  );

  if (client && client.active === false) {
    fail(`the E2E client ${CLIENT_NAME} is inactive; reactivate it`);
  }

  if (!client) {
    client = await request("/api/v1/clients/internal", {
      method: "POST",
      token,
      body: { name: CLIENT_NAME, businessName: CLIENT_NAME },
    });
  }

  if (client.accountingEntityId == null) {
    fail(`client ${CLIENT_NAME} has no accounting entity`);
  }

  const monthTrips = await findClientTrips(token, client, monthStart, todayIso);
  const existing = collectableFixture(monthTrips, client);
  if (existing) {
    console.log("seed: fixture already present");
    exportVariables(existing);
    return;
  }

  if (monthTrips.length > 0) {
    fail(
      `a fixture trip for ${CLIENT_NAME} already exists this month but has no open debt; check the CEDIS accounting entity or whether the debt was paid`,
    );
  }

  const batch = await pickBatch(token);
  const [drivers, routes] = await Promise.all([
    request("/api/employees?position=DRIVER", { token }),
    request("/api/v1/routes", { token }),
  ]);

  if (drivers.length === 0) fail("no driver available for the fixture trip");
  if (routes.length === 0) fail("no route available for the fixture trip");

  const trip = await request("/api/v1/trips", {
    method: "POST",
    token,
    body: {
      driverId: drivers[0].id,
      routeId: routes[0].id,
      departureDate: todayIso,
    },
  });

  await request("/api/v1/batch-sales", {
    method: "POST",
    token,
    body: {
      batchId: batch.id,
      tripId: trip.id,
      clientId: client.id,
      saleDate: todayIso,
      cartons: 1,
      saleTotal: 100,
      notes: "E2E cobranza",
    },
  });

  for (let attempt = 0; attempt < RETRY_ATTEMPTS; attempt += 1) {
    const todayTrips = await findClientTrips(token, client, todayIso, todayIso);
    const fixture = collectableFixture(todayTrips, client);
    if (fixture) {
      console.log(`seed: created trip #${fixture.trip.tripId}`);
      exportVariables(fixture);
      return;
    }
    await sleep(RETRY_DELAY_MS);
  }

  fail(
    "the sale was recorded but the collection fixture did not appear; check that the batch CEDIS has an EGGCEDIS accounting entity",
  );
};

main().catch((error) => {
  console.error(`seed: ${error instanceof Error ? error.message : error}`);
  process.exit(1);
});
