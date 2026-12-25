import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("@microsoft/fetch-event-source", () => ({
  fetchEventSource: vi.fn(),
}));

vi.mock("@/shared/api/http", () => {
  const mockGet = vi.fn();
  return {
    API_URL: "http://api.test",
    http: { get: mockGet },
  };
});

import { fetchEventSource } from "@microsoft/fetch-event-source";
import { http } from "@/shared/api/http";
import {
  downloadArtifact,
  listConversations,
  listMessages,
  streamChat,
} from "../api/assistant.api";

const mockedFetchEventSource = vi.mocked(fetchEventSource);
const mockedHttp = vi.mocked(http);

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.setItem("token", "test-token");
});

afterEach(() => {
  localStorage.removeItem("token");
});

describe("assistant.api", () => {
  it("lists conversations with the public tenant header", async () => {
    mockedHttp.get.mockResolvedValue({
      data: [
        { id: 5, title: "Ventas", updatedAt: "2026-12-23T10:00:00-05:00" },
      ],
    });

    const result = await listConversations();

    expect(mockedHttp.get).toHaveBeenCalledWith(
      "/api/v1/assistant/conversations",
      { headers: { "X-Business-Code": "public" } },
    );
    expect(result).toHaveLength(1);
  });

  it("lists messages of a conversation", async () => {
    mockedHttp.get.mockResolvedValue({
      data: [{ id: 1, role: "USER", content: "Hola", createdAt: "x" }],
    });

    const result = await listMessages(5);

    expect(mockedHttp.get).toHaveBeenCalledWith(
      "/api/v1/assistant/conversations/5/messages",
      { headers: { "X-Business-Code": "public" } },
    );
    expect(result[0].content).toBe("Hola");
  });

  it("downloads an artifact as a blob with the public tenant header", async () => {
    const blob = new Blob(["pdf"], { type: "application/pdf" });
    mockedHttp.get.mockResolvedValue({ data: blob });

    const result = await downloadArtifact(9);

    expect(mockedHttp.get).toHaveBeenCalledWith(
      "/api/v1/assistant/artifacts/9/download",
      {
        responseType: "blob",
        headers: { "X-Business-Code": "public" },
      },
    );
    expect(result).toBe(blob);
  });

  it("streams chat events with POST, JSON body and bearer token", async () => {
    mockedFetchEventSource.mockImplementation(async (_url, options) => {
      await options?.onopen?.({ ok: true, status: 200 } as Response);
      options?.onmessage?.({
        event: "status",
        data: "Analizando tu pregunta…",
        id: "",
        retry: undefined,
      } as never);
      options?.onmessage?.({
        event: "message",
        data: "Respuesta",
        id: "",
        retry: undefined,
      } as never);
    });
    const onEvent = vi.fn();

    await streamChat({ conversationId: 5, message: "Hola", onEvent });

    expect(mockedFetchEventSource).toHaveBeenCalledTimes(1);
    const [url, options] = mockedFetchEventSource.mock.calls[0];
    expect(url).toBe("http://api.test/api/v1/assistant/chat");
    expect(options?.method).toBe("POST");
    expect(options?.headers).toMatchObject({
      "Content-Type": "application/json",
      Accept: "text/event-stream",
      Authorization: "Bearer test-token",
      "X-Business-Code": "public",
    });
    expect(options?.body).toBe(
      JSON.stringify({ conversationId: 5, message: "Hola" }),
    );
    expect(onEvent).toHaveBeenCalledWith({
      event: "status",
      data: "Analizando tu pregunta…",
    });
    expect(onEvent).toHaveBeenCalledWith({
      event: "message",
      data: "Respuesta",
    });
  });

  it("rejects with a clear message when the server returns 403", async () => {
    mockedFetchEventSource.mockImplementation(async (_url, options) => {
      await options?.onopen?.({ ok: false, status: 403 } as Response);
    });

    await expect(
      streamChat({ message: "Hola", onEvent: vi.fn() }),
    ).rejects.toThrow("Solo administradores pueden usar el asistente.");
  });

  it("rejects with a clear message when the server returns 400", async () => {
    mockedFetchEventSource.mockImplementation(async (_url, options) => {
      await options?.onopen?.({ ok: false, status: 400 } as Response);
    });

    await expect(
      streamChat({ message: "Hola", onEvent: vi.fn() }),
    ).rejects.toThrow("El mensaje no es válido.");
  });

  it("triggers the logout flow and rejects with a clear message on 401", async () => {
    const listener = vi.fn();
    window.addEventListener("unauthorized", listener);
    mockedFetchEventSource.mockImplementation(async (_url, options) => {
      await options?.onopen?.({ ok: false, status: 401 } as Response);
    });

    await expect(
      streamChat({ message: "Hola", onEvent: vi.fn() }),
    ).rejects.toThrow("Tu sesión expiró");
    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener("unauthorized", listener);
  });

  it("propagates stream errors without retrying", async () => {
    mockedFetchEventSource.mockImplementation(async (_url, options) => {
      const thrown = new Error("Error de red");
      await options?.onerror?.(thrown);
    });

    await expect(
      streamChat({ message: "Hola", onEvent: vi.fn() }),
    ).rejects.toThrow("Error de red");
  });
});
