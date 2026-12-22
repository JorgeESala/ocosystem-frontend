type ChunkReloadStorage = Pick<Storage, "getItem" | "setItem">;

export type ChunkReloadEnvironment = {
  storage: ChunkReloadStorage;
  reload: () => void;
  now: () => number;
};

const RELOAD_GUARD_KEY = "ocosur:chunk-reload-at";
const RELOAD_GUARD_WINDOW_MS = 30_000;
const CHUNK_ERROR_MARKERS = [
  "failed to fetch dynamically imported module",
  "error loading dynamically imported module",
  "importing a module script failed",
  "expected a javascript-or-wasm module script",
  'mime type of "text/html"',
  "mime type of 'text/html'",
];

let reloadRequested = false;

const readErrorMessage = (error: unknown): string => {
  if (typeof error === "string") return error;
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error) {
    const message = (error as { message?: unknown }).message;
    return typeof message === "string" ? message : "";
  }
  return "";
};

export const isChunkLoadError = (error: unknown): boolean => {
  const message = readErrorMessage(error).toLowerCase();
  return CHUNK_ERROR_MARKERS.some((marker) => message.includes(marker));
};

export const canRecoverChunkError = (): boolean =>
  typeof navigator === "undefined" || navigator.onLine !== false;

export const reloadOnceForChunkError = (
  environment: Partial<ChunkReloadEnvironment> = {},
): boolean => {
  if (reloadRequested) return true;
  try {
    const storage = environment.storage ?? window.sessionStorage;
    const now = environment.now ?? (() => Date.now());
    const stored = storage.getItem(RELOAD_GUARD_KEY);
    const lastReloadAt = stored == null ? Number.NaN : Number(stored);
    const currentTime = now();
    if (
      Number.isFinite(lastReloadAt) &&
      currentTime - lastReloadAt < RELOAD_GUARD_WINDOW_MS
    ) {
      return false;
    }
    storage.setItem(RELOAD_GUARD_KEY, String(currentTime));
  } catch {
    return false;
  }
  reloadRequested = true;
  const reload = environment.reload ?? (() => window.location.reload());
  reload();
  return true;
};

export const installChunkRecovery = (
  target: Pick<Window, "addEventListener"> = window,
  environment: Partial<ChunkReloadEnvironment> = {},
): void => {
  target.addEventListener("vite:preloadError", () => {
    if (!canRecoverChunkError()) return;
    reloadOnceForChunkError(environment);
  });
};
