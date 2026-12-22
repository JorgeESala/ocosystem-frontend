import { beforeEach, describe, expect, it, vi } from "vitest";

type ChunkRecovery = typeof import("../chunkRecovery");

const memoryStorage = () => {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
};

let recovery: ChunkRecovery;

const loadRecovery = async () => {
  vi.resetModules();
  recovery = await import("../chunkRecovery");
  return recovery;
};

describe("chunkRecovery", () => {
  beforeEach(async () => {
    await loadRecovery();
  });

  it("detecta errores de carga de módulos dinámicos", () => {
    expect(
      recovery.isChunkLoadError(
        new TypeError(
          "Failed to fetch dynamically imported module: https://ocosur.app/assets/exceljs.min-Dadn66-9.js",
        ),
      ),
    ).toBe(true);
    expect(
      recovery.isChunkLoadError(
        new TypeError("error loading dynamically imported module"),
      ),
    ).toBe(true);
    expect(
      recovery.isChunkLoadError(new Error("Importing a module script failed.")),
    ).toBe(true);
    expect(
      recovery.isChunkLoadError(
        new Error(
          'Failed to load module script: Expected a JavaScript-or-Wasm module script but the server responded with a MIME type of "text/html".',
        ),
      ),
    ).toBe(true);
    expect(
      recovery.isChunkLoadError("Failed to fetch dynamically imported module"),
    ).toBe(true);
  });

  it("ignora errores que no son de carga de módulos", () => {
    expect(
      recovery.isChunkLoadError(new Error("No se pudo generar el Excel")),
    ).toBe(false);
    expect(recovery.isChunkLoadError(null)).toBe(false);
    expect(recovery.isChunkLoadError({ message: "network down" })).toBe(false);
    expect(recovery.isChunkLoadError(new Error("Failed to fetch"))).toBe(false);
  });

  it("recarga una sola vez aunque se vuelva a llamar en la misma página", () => {
    const storage = memoryStorage();
    const reload = vi.fn();
    const env = { storage, reload, now: () => 1_000 };

    expect(recovery.reloadOnceForChunkError(env)).toBe(true);
    expect(recovery.reloadOnceForChunkError(env)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("evita un ciclo de recargas dentro de la ventana de protección", async () => {
    const storage = memoryStorage();
    const reload = vi.fn();

    expect(
      recovery.reloadOnceForChunkError({
        storage,
        reload,
        now: () => 1_000,
      }),
    ).toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);

    await loadRecovery();
    expect(
      recovery.reloadOnceForChunkError({
        storage,
        reload,
        now: () => 2_000,
      }),
    ).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("permite recargar cuando ya pasó la ventana de protección", async () => {
    const storage = memoryStorage();
    const reload = vi.fn();

    expect(
      recovery.reloadOnceForChunkError({
        storage,
        reload,
        now: () => 1_000,
      }),
    ).toBe(true);

    await loadRecovery();
    expect(
      recovery.reloadOnceForChunkError({
        storage,
        reload,
        now: () => 31_000,
      }),
    ).toBe(true);
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it("no recarga si el almacenamiento de sesión no está disponible", () => {
    const reload = vi.fn();
    const storage = {
      getItem: () => {
        throw new Error("Bloqueado");
      },
      setItem: () => undefined,
    };

    expect(
      recovery.reloadOnceForChunkError({
        storage,
        reload,
        now: () => 1_000,
      }),
    ).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });

  it("no recarga si el almacenamiento falla al resolverse", () => {
    const reload = vi.fn();
    const environment = Object.defineProperty(
      { reload, now: () => 1_000 },
      "storage",
      {
        get: () => {
          throw new Error("Bloqueado");
        },
      },
    );

    expect(recovery.reloadOnceForChunkError(environment)).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });

  it("no recarga cuando el navegador está sin conexión", () => {
    const onLineDescriptor = Object.getOwnPropertyDescriptor(
      window.navigator,
      "onLine",
    );
    try {
      Object.defineProperty(window.navigator, "onLine", {
        configurable: true,
        get: () => false,
      });
      const handlers = new Map<string, EventListener>();
      const target = {
        addEventListener: (type: string, listener: EventListener) => {
          handlers.set(type, listener);
        },
      } as unknown as Pick<Window, "addEventListener">;
      const reload = vi.fn();

      recovery.installChunkRecovery(target, {
        storage: memoryStorage(),
        reload,
        now: () => 1_000,
      });

      expect(recovery.canRecoverChunkError()).toBe(false);
      handlers.get("vite:preloadError")?.(new Event("vite:preloadError"));
      expect(reload).not.toHaveBeenCalled();
    } finally {
      if (onLineDescriptor) {
        Object.defineProperty(window.navigator, "onLine", onLineDescriptor);
      } else {
        delete (window.navigator as unknown as { onLine?: boolean }).onLine;
      }
    }
  });

  it("instala el manejador de vite:preloadError", () => {
    const handlers = new Map<string, EventListener>();
    const target = {
      addEventListener: (type: string, listener: EventListener) => {
        handlers.set(type, listener);
      },
    } as unknown as Pick<Window, "addEventListener">;
    const reload = vi.fn();

    recovery.installChunkRecovery(target, {
      storage: memoryStorage(),
      reload,
      now: () => 1_000,
    });

    expect(handlers.has("vite:preloadError")).toBe(true);
    handlers.get("vite:preloadError")?.(new Event("vite:preloadError"));
    expect(reload).toHaveBeenCalledTimes(1);
  });
});
