import { StrictMode } from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("../api/assistant.api", () => ({
  listConversations: vi.fn(),
  listMessages: vi.fn(),
  streamChat: vi.fn(),
  downloadArtifact: vi.fn(),
}));

import AssistantDrawer from "../components/AssistantDrawer";
import {
  downloadArtifact,
  listConversations,
  listMessages,
  streamChat,
} from "../api/assistant.api";

const mockedListConversations = vi.mocked(listConversations);
const mockedListMessages = vi.mocked(listMessages);
const mockedStreamChat = vi.mocked(streamChat);
const mockedDownloadArtifact = vi.mocked(downloadArtifact);
const originalCreateObjectURL = URL.createObjectURL;
const originalRevokeObjectURL = URL.revokeObjectURL;

afterEach(() => {
  vi.restoreAllMocks();
  Object.defineProperty(URL, "createObjectURL", {
    value: originalCreateObjectURL,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(URL, "revokeObjectURL", {
    value: originalRevokeObjectURL,
    configurable: true,
    writable: true,
  });
});

beforeEach(() => {
  vi.clearAllMocks();
  mockedDownloadArtifact.mockReset();
  mockedListConversations.mockResolvedValue([]);
  mockedListMessages.mockResolvedValue([]);
});

describe("AssistantDrawer", () => {
  it("opens the chat drawer when clicking the launcher", async () => {
    const user = userEvent.setup();
    render(<AssistantDrawer />);

    expect(
      screen.getByRole("button", { name: "Abrir asistente" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Abrir asistente" }));

    expect(screen.getByText("Asistente OCOSYSTEM")).toBeInTheDocument();
    expect(screen.getByLabelText("Escribe tu pregunta")).toBeInTheDocument();
    await waitFor(() => expect(mockedListConversations).toHaveBeenCalled());
  });

  it("sends a message and renders status, answer and conversation refresh", async () => {
    const user = userEvent.setup();
    mockedStreamChat.mockImplementation(async ({ onEvent }) => {
      onEvent({
        event: "status",
        data: JSON.stringify({ message: "Analizando tu pregunta…" }),
      });
      onEvent({
        event: "message",
        data: JSON.stringify({ content: "Vendimos 150 kg este año." }),
      });
      onEvent({
        event: "done",
        data: JSON.stringify({ conversationId: 5, messageId: 9 }),
      });
    });
    render(<AssistantDrawer />);

    await user.click(screen.getByRole("button", { name: "Abrir asistente" }));
    await user.type(
      screen.getByLabelText("Escribe tu pregunta"),
      "¿Cuánto vendimos?",
    );
    await user.click(screen.getByRole("button", { name: "Enviar" }));

    expect(mockedStreamChat).toHaveBeenCalledWith(
      expect.objectContaining({
        conversationId: null,
        message: "¿Cuánto vendimos?",
      }),
    );
    expect(await screen.findByText("¿Cuánto vendimos?")).toBeInTheDocument();
    expect(
      await screen.findByText("Vendimos 150 kg este año."),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(mockedListConversations).toHaveBeenCalledTimes(2),
    );
  });

  it("shows the error event returned by the assistant", async () => {
    const user = userEvent.setup();
    mockedStreamChat.mockImplementation(async ({ onEvent }) => {
      onEvent({
        event: "error",
        data: JSON.stringify({
          message:
            "No se pudo obtener respuesta del asistente en este momento.",
        }),
      });
    });
    render(<AssistantDrawer />);

    await user.click(screen.getByRole("button", { name: "Abrir asistente" }));
    await user.type(screen.getByLabelText("Escribe tu pregunta"), "Hola");
    await user.click(screen.getByRole("button", { name: "Enviar" }));

    expect(
      await screen.findByText(
        "No se pudo obtener respuesta del asistente en este momento.",
      ),
    ).toBeInTheDocument();
  });

  it("loads a previous conversation and can start a new chat", async () => {
    const user = userEvent.setup();
    mockedListConversations.mockResolvedValue([
      {
        id: 5,
        title: "Ventas de pollo",
        updatedAt: "2026-12-23T10:00:00-05:00",
      },
    ]);
    mockedListMessages.mockResolvedValue([
      { id: 1, role: "USER", content: "Hola", createdAt: "x" },
      { id: 2, role: "ASSISTANT", content: "Respuesta previa", createdAt: "y" },
    ]);
    mockedStreamChat.mockResolvedValue(undefined);
    render(<AssistantDrawer />);

    await user.click(screen.getByRole("button", { name: "Abrir asistente" }));
    await user.selectOptions(screen.getByLabelText("Conversación"), "5");

    expect(await screen.findByText("Respuesta previa")).toBeInTheDocument();
    expect(mockedListMessages).toHaveBeenCalledWith(5);

    await user.click(screen.getByRole("button", { name: "Nuevo chat" }));
    expect(screen.queryByText("Respuesta previa")).not.toBeInTheDocument();

    await user.type(screen.getByLabelText("Escribe tu pregunta"), "Otra");
    await user.click(screen.getByRole("button", { name: "Enviar" }));
    expect(mockedStreamChat).toHaveBeenCalledWith(
      expect.objectContaining({ conversationId: null, message: "Otra" }),
    );
  });

  it("sends with Enter and shows a rejected connection error", async () => {
    const user = userEvent.setup();
    mockedStreamChat.mockRejectedValue(
      new Error("No se pudo conectar con el asistente."),
    );
    render(<AssistantDrawer />);

    await user.click(screen.getByRole("button", { name: "Abrir asistente" }));
    await user.type(
      screen.getByLabelText("Escribe tu pregunta"),
      "Hola{Enter}",
    );

    expect(mockedStreamChat).toHaveBeenCalledWith(
      expect.objectContaining({ message: "Hola", conversationId: null }),
    );
    expect(
      await screen.findByText("No se pudo conectar con el asistente."),
    ).toBeInTheDocument();
  });

  it("shows a message when the stream ends without a response", async () => {
    const user = userEvent.setup();
    mockedStreamChat.mockResolvedValue(undefined);
    render(<AssistantDrawer />);

    await user.click(screen.getByRole("button", { name: "Abrir asistente" }));
    await user.type(screen.getByLabelText("Escribe tu pregunta"), "Hola");
    await user.click(screen.getByRole("button", { name: "Enviar" }));

    expect(
      await screen.findByText("No se recibió respuesta del asistente."),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(mockedListConversations).toHaveBeenCalledTimes(2),
    );
  });

  it("does not submit with Shift+Enter and keeps the newline", async () => {
    const user = userEvent.setup();
    render(<AssistantDrawer />);

    await user.click(screen.getByRole("button", { name: "Abrir asistente" }));
    const input = screen.getByLabelText("Escribe tu pregunta");
    await user.type(input, "Hola{Shift>}{Enter}{/Shift}mundo");

    expect(mockedStreamChat).not.toHaveBeenCalled();
    expect(input).toHaveValue("Hola\nmundo");
  });

  it("aborts the stream when clicking Detener", async () => {
    const user = userEvent.setup();
    mockedStreamChat.mockImplementation(
      ({ signal }) =>
        new Promise<void>((resolve) => {
          signal?.addEventListener("abort", () => resolve());
        }),
    );
    render(<AssistantDrawer />);

    await user.click(screen.getByRole("button", { name: "Abrir asistente" }));
    await user.type(screen.getByLabelText("Escribe tu pregunta"), "Hola");
    await user.click(screen.getByRole("button", { name: "Enviar" }));

    const stopButton = await screen.findByRole("button", {
      name: "Detener",
    });
    await user.click(stopButton);

    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: "Detener" }),
      ).not.toBeInTheDocument(),
    );
    expect(await screen.findByText("Respuesta detenida.")).toBeInTheDocument();
    expect(screen.queryByText("Pensando…")).not.toBeInTheDocument();
    expect(
      screen.queryByText("No se recibió respuesta del asistente."),
    ).not.toBeInTheDocument();
    await waitFor(() =>
      expect(mockedListConversations).toHaveBeenCalledTimes(2),
    );
  });

  it("aborting mid-stream does not leak an error into the selected conversation", async () => {
    const user = userEvent.setup();
    mockedListConversations.mockResolvedValue([
      { id: 5, title: "Ventas", updatedAt: "2026-12-23T10:00:00-05:00" },
    ]);
    mockedListMessages.mockResolvedValue([
      { id: 2, role: "ASSISTANT", content: "Respuesta previa", createdAt: "y" },
    ]);
    mockedStreamChat.mockImplementation(
      ({ signal }) =>
        new Promise<void>((resolve) => {
          signal?.addEventListener("abort", () => resolve());
        }),
    );
    render(<AssistantDrawer />);

    await user.click(screen.getByRole("button", { name: "Abrir asistente" }));
    await waitFor(() =>
      expect(screen.getByLabelText("Conversación")).toBeInTheDocument(),
    );
    await user.type(screen.getByLabelText("Escribe tu pregunta"), "Hola");
    await user.click(screen.getByRole("button", { name: "Enviar" }));
    await user.selectOptions(screen.getByLabelText("Conversación"), "5");

    expect(await screen.findByText("Respuesta previa")).toBeInTheDocument();
    expect(screen.queryByText("Pensando…")).not.toBeInTheDocument();
    expect(screen.queryByText("Respuesta detenida.")).not.toBeInTheDocument();
    expect(
      screen.queryByText("No se recibió respuesta del asistente."),
    ).not.toBeInTheDocument();
  });

  it("does not submit while an IME composition is active", async () => {
    const user = userEvent.setup();
    render(<AssistantDrawer />);

    await user.click(screen.getByRole("button", { name: "Abrir asistente" }));
    const input = screen.getByLabelText("Escribe tu pregunta");
    await user.type(input, "Hola");
    fireEvent.keyDown(input, { key: "Enter", isComposing: true });

    expect(mockedStreamChat).not.toHaveBeenCalled();
  });

  it("renders artifact cards from SSE events and downloads or opens them", async () => {
    const user = userEvent.setup();
    const artifact = {
      id: 7,
      messageId: 6,
      filename: "comparacion-pollo-vivo.pdf",
      format: "pdf",
      mimeType: "application/pdf",
      sizeBytes: 2048,
    };
    mockedStreamChat.mockImplementation(async ({ onEvent }) => {
      onEvent({ event: "artifact", data: JSON.stringify(artifact) });
      onEvent({
        event: "message",
        data: JSON.stringify({ content: "Listo, aquí está tu reporte." }),
      });
      onEvent({
        event: "done",
        data: JSON.stringify({ conversationId: 5, messageId: 6 }),
      });
    });
    const blob = new Blob(["pdf"], { type: "application/pdf" });
    mockedDownloadArtifact.mockResolvedValue(blob);
    const createObjectURL = vi.fn(() => "blob:reporte");
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, "createObjectURL", {
      value: createObjectURL,
      configurable: true,
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      value: revokeObjectURL,
      configurable: true,
    });
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});
    const fakeLocation = { href: "" };
    const fakeWindow = {
      opener: {} as unknown,
      location: fakeLocation,
      close: vi.fn(),
    };
    const openSpy = vi
      .spyOn(window, "open")
      .mockImplementation(() => fakeWindow as unknown as Window);
    render(<AssistantDrawer />);

    await user.click(screen.getByRole("button", { name: "Abrir asistente" }));
    await user.type(
      screen.getByLabelText("Escribe tu pregunta"),
      "Genera el reporte",
    );
    await user.click(screen.getByRole("button", { name: "Enviar" }));

    expect(
      await screen.findByText("comparacion-pollo-vivo.pdf"),
    ).toBeInTheDocument();
    expect(screen.getByText(/2 KB/)).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", {
        name: "Descargar comparacion-pollo-vivo.pdf",
      }),
    );
    await waitFor(() => expect(mockedDownloadArtifact).toHaveBeenCalledWith(7));
    expect(createObjectURL).toHaveBeenCalledWith(blob);
    expect(clickSpy).toHaveBeenCalled();

    await user.click(
      screen.getByRole("button", { name: "Abrir comparacion-pollo-vivo.pdf" }),
    );
    await waitFor(() => expect(openSpy).toHaveBeenCalledWith("", "_blank"));
    expect(fakeLocation.href).toBe("blob:reporte");
    expect(fakeWindow.opener).toBeNull();
    clickSpy.mockRestore();
    openSpy.mockRestore();
  });

  it("shows a clear error when the browser blocks the new tab", async () => {
    const user = userEvent.setup();
    mockedListConversations.mockResolvedValue([
      { id: 5, title: "Reporte", updatedAt: "x" },
    ]);
    mockedListMessages.mockResolvedValue([
      {
        id: 2,
        role: "ASSISTANT",
        content: "Listo",
        createdAt: "y",
        artifacts: [
          {
            id: 7,
            messageId: 2,
            filename: "reporte.pdf",
            format: "pdf",
            mimeType: "application/pdf",
            sizeBytes: 2048,
          },
        ],
      },
    ]);
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
    render(<AssistantDrawer />);

    await user.click(screen.getByRole("button", { name: "Abrir asistente" }));
    await waitFor(() =>
      expect(screen.getByLabelText("Conversación")).toBeInTheDocument(),
    );
    await user.selectOptions(screen.getByLabelText("Conversación"), "5");
    await user.click(
      await screen.findByRole("button", { name: "Abrir reporte.pdf" }),
    );

    expect(
      await screen.findByText(/bloqueó la ventana emergente/),
    ).toBeInTheDocument();
    expect(mockedDownloadArtifact).not.toHaveBeenCalled();
    openSpy.mockRestore();
  });

  it("closes the opened tab and reports an error when the download fails", async () => {
    const user = userEvent.setup();
    mockedListConversations.mockResolvedValue([
      { id: 5, title: "Reporte", updatedAt: "x" },
    ]);
    mockedListMessages.mockResolvedValue([
      {
        id: 2,
        role: "ASSISTANT",
        content: "Listo",
        createdAt: "y",
        artifacts: [
          {
            id: 7,
            messageId: 2,
            filename: "reporte.pdf",
            format: "pdf",
            mimeType: "application/pdf",
            sizeBytes: 2048,
          },
        ],
      },
    ]);
    const fakeWindow = {
      opener: {} as unknown,
      location: { href: "" },
      close: vi.fn(),
    };
    const openSpy = vi
      .spyOn(window, "open")
      .mockImplementation(() => fakeWindow as unknown as Window);
    mockedDownloadArtifact.mockRejectedValue(new Error("boom"));
    render(<AssistantDrawer />);

    await user.click(screen.getByRole("button", { name: "Abrir asistente" }));
    await waitFor(() =>
      expect(screen.getByLabelText("Conversación")).toBeInTheDocument(),
    );
    await user.selectOptions(screen.getByLabelText("Conversación"), "5");
    await user.click(
      await screen.findByRole("button", { name: "Abrir reporte.pdf" }),
    );

    expect(
      await screen.findByText("No se pudo abrir el archivo. Intenta de nuevo."),
    ).toBeInTheDocument();
    expect(fakeWindow.close).toHaveBeenCalled();
    openSpy.mockRestore();
  });

  it("dedupes repeated artifact events and ignores malformed payloads", async () => {
    const user = userEvent.setup();
    const artifact = {
      id: 7,
      messageId: 6,
      filename: "reporte.pdf",
      format: "pdf",
      mimeType: "application/pdf",
      sizeBytes: 2048,
    };
    mockedStreamChat.mockImplementation(async ({ onEvent }) => {
      onEvent({ event: "artifact", data: JSON.stringify(artifact) });
      onEvent({ event: "artifact", data: "not-json" });
      onEvent({
        event: "artifact",
        data: JSON.stringify({ ...artifact, sizeBytes: 4096 }),
      });
      onEvent({
        event: "message",
        data: JSON.stringify({ content: "Listo" }),
      });
      onEvent({
        event: "done",
        data: JSON.stringify({ conversationId: 5, messageId: 6 }),
      });
    });
    render(<AssistantDrawer />);

    await user.click(screen.getByRole("button", { name: "Abrir asistente" }));
    await user.type(screen.getByLabelText("Escribe tu pregunta"), "Reporte");
    await user.click(screen.getByRole("button", { name: "Enviar" }));

    expect(await screen.findByText("reporte.pdf")).toBeInTheDocument();
    expect(screen.getAllByTestId("assistant-artifact")).toHaveLength(1);
    expect(screen.getByText(/4 KB/)).toBeInTheDocument();
  });

  it("shows artifacts from history and reports download errors", async () => {
    const user = userEvent.setup();
    mockedListConversations.mockResolvedValue([
      { id: 5, title: "Reporte", updatedAt: "2026-12-24T10:00:00-05:00" },
    ]);
    mockedListMessages.mockResolvedValue([
      { id: 1, role: "USER", content: "Genera reporte", createdAt: "x" },
      {
        id: 2,
        role: "ASSISTANT",
        content: "Listo",
        createdAt: "y",
        artifacts: [
          {
            id: 9,
            messageId: 2,
            filename: "reporte.xlsx",
            format: "xlsx",
            mimeType:
              "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            sizeBytes: 1024,
          },
        ],
      },
    ]);
    mockedDownloadArtifact.mockRejectedValue(new Error("boom"));
    render(<AssistantDrawer />);

    await user.click(screen.getByRole("button", { name: "Abrir asistente" }));
    await waitFor(() =>
      expect(screen.getByLabelText("Conversación")).toBeInTheDocument(),
    );
    await user.selectOptions(screen.getByLabelText("Conversación"), "5");

    expect(await screen.findByText("reporte.xlsx")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Abrir reporte.xlsx" }),
    ).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Descargar reporte.xlsx" }),
    );
    expect(
      await screen.findByText(
        "No se pudo descargar el archivo. Intenta de nuevo.",
      ),
    ).toBeInTheDocument();
  });

  it("renders assistant content as plain text (no HTML injection)", async () => {
    const user = userEvent.setup();
    const dangerous = '<img src=x onerror="alert(1)">';
    mockedStreamChat.mockImplementation(async ({ onEvent }) => {
      onEvent({
        event: "message",
        data: JSON.stringify({ content: dangerous }),
      });
    });
    render(<AssistantDrawer />);

    await user.click(screen.getByRole("button", { name: "Abrir asistente" }));
    await user.type(screen.getByLabelText("Escribe tu pregunta"), "Hola");
    await user.click(screen.getByRole("button", { name: "Enviar" }));

    expect(await screen.findByText(dangerous)).toBeInTheDocument();
    expect(document.querySelector("img")).toBeNull();
  });

  it("shows an error when the selected conversation cannot be loaded", async () => {
    const user = userEvent.setup();
    mockedListConversations.mockResolvedValue([
      { id: 5, title: "Ventas", updatedAt: "2026-12-23T10:00:00-05:00" },
    ]);
    mockedListMessages.mockRejectedValue(new Error("boom"));
    render(<AssistantDrawer />);

    await user.click(screen.getByRole("button", { name: "Abrir asistente" }));
    await waitFor(() =>
      expect(screen.getByLabelText("Conversación")).toBeInTheDocument(),
    );
    await user.selectOptions(screen.getByLabelText("Conversación"), "5");

    expect(
      await screen.findByText("No se pudo cargar la conversación."),
    ).toBeInTheDocument();
  });

  it("auto-downloads the artifact flagged by the SSE event without clicking", async () => {
    const user = userEvent.setup();
    const artifact = {
      id: 7,
      messageId: 6,
      filename: "reporte-enero-2026.pdf",
      format: "pdf",
      mimeType: "application/pdf",
      sizeBytes: 2048,
      autoDownload: true,
    };
    mockedStreamChat.mockImplementation(async ({ onEvent }) => {
      onEvent({ event: "artifact", data: JSON.stringify(artifact) });
      onEvent({
        event: "message",
        data: JSON.stringify({
          content: "Listo, tu reporte se está descargando.",
        }),
      });
      onEvent({
        event: "done",
        data: JSON.stringify({ conversationId: 5, messageId: 6 }),
      });
    });
    const blob = new Blob(["pdf"], { type: "application/pdf" });
    mockedDownloadArtifact.mockResolvedValue(blob);
    const createObjectURL = vi.fn(() => "blob:auto");
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, "createObjectURL", {
      value: createObjectURL,
      configurable: true,
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      value: revokeObjectURL,
      configurable: true,
    });
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});
    render(<AssistantDrawer />);

    await user.click(screen.getByRole("button", { name: "Abrir asistente" }));
    await user.type(screen.getByLabelText("Escribe tu pregunta"), "Reporte");
    await user.click(screen.getByRole("button", { name: "Enviar" }));

    await waitFor(() => expect(mockedDownloadArtifact).toHaveBeenCalledWith(7));
    expect(mockedDownloadArtifact).toHaveBeenCalledTimes(1);
    expect(createObjectURL).toHaveBeenCalledWith(blob);
    expect(clickSpy).toHaveBeenCalled();
    expect(
      await screen.findByText("reporte-enero-2026.pdf"),
    ).toBeInTheDocument();
  });

  it("locks artifact actions while the automatic download is in progress", async () => {
    const user = userEvent.setup();
    let resolveDownload!: (blob: Blob) => void;
    mockedDownloadArtifact.mockImplementation(
      () =>
        new Promise<Blob>((resolve) => {
          resolveDownload = resolve;
        }),
    );
    mockedStreamChat.mockImplementation(async ({ onEvent }) => {
      onEvent({
        event: "artifact",
        data: JSON.stringify({
          id: 7,
          messageId: 6,
          filename: "reporte.pdf",
          format: "pdf",
          mimeType: "application/pdf",
          sizeBytes: 1024,
          autoDownload: true,
        }),
      });
      onEvent({
        event: "message",
        data: JSON.stringify({ content: "Listo" }),
      });
      onEvent({
        event: "done",
        data: JSON.stringify({ conversationId: 5, messageId: 6 }),
      });
    });
    const createObjectURL = vi.fn(() => "blob:auto");
    Object.defineProperty(URL, "createObjectURL", {
      value: createObjectURL,
      configurable: true,
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      value: vi.fn(),
      configurable: true,
    });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    render(<AssistantDrawer />);

    await user.click(screen.getByRole("button", { name: "Abrir asistente" }));
    await user.type(screen.getByLabelText("Escribe tu pregunta"), "Reporte");
    await user.click(screen.getByRole("button", { name: "Enviar" }));

    await waitFor(() => expect(mockedDownloadArtifact).toHaveBeenCalledWith(7));
    const downloadButton = await screen.findByRole("button", {
      name: "Descargar reporte.pdf",
    });
    expect(downloadButton).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Abrir reporte.pdf" }),
    ).toBeDisabled();
    await user.click(downloadButton);
    expect(mockedDownloadArtifact).toHaveBeenCalledTimes(1);

    resolveDownload(new Blob(["pdf"], { type: "application/pdf" }));
    await waitFor(() => expect(downloadButton).not.toBeDisabled());
  });

  it("downloads only once under StrictMode", async () => {
    const user = userEvent.setup();
    mockedStreamChat.mockImplementation(async ({ onEvent }) => {
      onEvent({
        event: "artifact",
        data: JSON.stringify({
          id: 7,
          messageId: 6,
          filename: "reporte.pdf",
          format: "pdf",
          mimeType: "application/pdf",
          sizeBytes: 1024,
          autoDownload: true,
        }),
      });
      onEvent({
        event: "done",
        data: JSON.stringify({ conversationId: 5, messageId: 6 }),
      });
    });
    mockedDownloadArtifact.mockResolvedValue(
      new Blob(["pdf"], { type: "application/pdf" }),
    );
    Object.defineProperty(URL, "createObjectURL", {
      value: vi.fn(() => "blob:auto"),
      configurable: true,
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      value: vi.fn(),
      configurable: true,
    });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    render(
      <StrictMode>
        <AssistantDrawer />
      </StrictMode>,
    );

    await user.click(screen.getByRole("button", { name: "Abrir asistente" }));
    await user.type(screen.getByLabelText("Escribe tu pregunta"), "Reporte");
    await user.click(screen.getByRole("button", { name: "Enviar" }));

    await waitFor(() => expect(mockedDownloadArtifact).toHaveBeenCalledWith(7));
    expect(mockedDownloadArtifact).toHaveBeenCalledTimes(1);
  });

  it("does not auto-download artifacts loaded from history", async () => {
    const user = userEvent.setup();
    mockedListConversations.mockResolvedValue([
      { id: 5, title: "Reporte", updatedAt: "2026-12-24T10:00:00-05:00" },
    ]);
    mockedListMessages.mockResolvedValue([
      {
        id: 2,
        role: "ASSISTANT",
        content: "Listo",
        createdAt: "y",
        artifacts: [
          {
            id: 9,
            messageId: 2,
            filename: "reporte.pdf",
            format: "pdf",
            mimeType: "application/pdf",
            sizeBytes: 1024,
            autoDownload: true,
          },
        ],
      },
    ]);
    render(<AssistantDrawer />);

    await user.click(screen.getByRole("button", { name: "Abrir asistente" }));
    await waitFor(() =>
      expect(screen.getByLabelText("Conversación")).toBeInTheDocument(),
    );
    await user.selectOptions(screen.getByLabelText("Conversación"), "5");

    expect(await screen.findByText("reporte.pdf")).toBeInTheDocument();
    expect(mockedDownloadArtifact).not.toHaveBeenCalled();
  });

  it("reports an error when the automatic download fails", async () => {
    const user = userEvent.setup();
    mockedStreamChat.mockImplementation(async ({ onEvent }) => {
      onEvent({
        event: "artifact",
        data: JSON.stringify({
          id: 8,
          messageId: 6,
          filename: "reporte.pdf",
          format: "pdf",
          mimeType: "application/pdf",
          sizeBytes: 1024,
          autoDownload: true,
        }),
      });
      onEvent({
        event: "done",
        data: JSON.stringify({ conversationId: 5, messageId: 6 }),
      });
    });
    mockedDownloadArtifact.mockRejectedValue(new Error("boom"));
    render(<AssistantDrawer />);

    await user.click(screen.getByRole("button", { name: "Abrir asistente" }));
    await user.type(screen.getByLabelText("Escribe tu pregunta"), "Reporte");
    await user.click(screen.getByRole("button", { name: "Enviar" }));

    expect(
      await screen.findByText(
        "No se pudo descargar el archivo. Intenta de nuevo.",
      ),
    ).toBeInTheDocument();

    mockedStreamChat.mockImplementation(async ({ onEvent }) => {
      onEvent({
        event: "message",
        data: JSON.stringify({ content: "Nueva respuesta" }),
      });
      onEvent({
        event: "done",
        data: JSON.stringify({ conversationId: 5, messageId: 7 }),
      });
    });
    await user.type(screen.getByLabelText("Escribe tu pregunta"), "Otra");
    await user.click(screen.getByRole("button", { name: "Enviar" }));
    expect(await screen.findByText("Nueva respuesta")).toBeInTheDocument();
    await waitFor(() =>
      expect(
        screen.queryByText(
          "No se pudo descargar el archivo. Intenta de nuevo.",
        ),
      ).not.toBeInTheDocument(),
    );
  });

  it("opens design proposals in a sandboxed preview modal", async () => {
    const user = userEvent.setup();
    mockedListConversations.mockResolvedValue([
      { id: 5, title: "Propuesta", updatedAt: "2026-12-25T10:00:00-05:00" },
    ]);
    mockedListMessages.mockResolvedValue([
      {
        id: 2,
        role: "ASSISTANT",
        content: "Aquí está tu propuesta.",
        createdAt: "y",
        artifacts: [
          {
            id: 9,
            messageId: 2,
            filename: "propuesta-dashboard.html",
            format: "html",
            mimeType: "text/html;charset=UTF-8",
            sizeBytes: 2048,
            kind: "design_proposal",
          },
        ],
      },
    ]);
    mockedDownloadArtifact.mockResolvedValue(
      new Blob(
        [
          '<!DOCTYPE html><html><head><meta http-equiv="refresh" content="0;url=https://evil.test"><title>x</title></head><body><h1>Propuesta segura</h1><img src="https://evil.test/x.png"></body></html>',
        ],
        { type: "text/html" },
      ),
    );
    const createObjectURL = vi.fn(() => "blob:propuesta");
    Object.defineProperty(URL, "createObjectURL", {
      value: createObjectURL,
      configurable: true,
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      value: vi.fn(),
      configurable: true,
    });
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});
    const openSpy = vi.spyOn(window, "open");
    render(<AssistantDrawer />);

    await user.click(screen.getByRole("button", { name: "Abrir asistente" }));
    await waitFor(() =>
      expect(screen.getByLabelText("Conversación")).toBeInTheDocument(),
    );
    await user.selectOptions(screen.getByLabelText("Conversación"), "5");
    await user.click(
      await screen.findByRole("button", {
        name: "Abrir propuesta-dashboard.html",
      }),
    );

    const iframe = await screen.findByTitle(
      "Vista previa de propuesta-dashboard.html",
    );
    expect(iframe).toHaveAttribute("sandbox", "");
    expect(iframe.getAttribute("srcdoc")).toContain("Propuesta segura");
    expect(iframe.getAttribute("srcdoc")).toContain("Content-Security-Policy");
    expect(iframe.getAttribute("srcdoc")).toContain("default-src 'none'");
    expect(iframe.getAttribute("srcdoc")).toContain("script-src 'none'");
    expect(iframe.getAttribute("srcdoc")).not.toContain('http-equiv="refresh"');
    expect(
      screen.getByRole("dialog", { name: /propuesta-dashboard\.html/ }),
    ).toBeInTheDocument();
    expect(mockedDownloadArtifact).toHaveBeenCalledWith(9);
    expect(openSpy).not.toHaveBeenCalled();

    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(
        screen.queryByTitle("Vista previa de propuesta-dashboard.html"),
      ).not.toBeInTheDocument(),
    );
    expect(screen.getByLabelText("Escribe tu pregunta")).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", {
        name: "Descargar propuesta-dashboard.html",
      }),
    );
    await waitFor(() => expect(createObjectURL).toHaveBeenCalled());
    expect(clickSpy).toHaveBeenCalled();
  });

  it("keeps opening HTML report artifacts in a new tab", async () => {
    const user = userEvent.setup();
    mockedListConversations.mockResolvedValue([
      { id: 5, title: "Reporte", updatedAt: "2026-12-25T10:00:00-05:00" },
    ]);
    mockedListMessages.mockResolvedValue([
      {
        id: 2,
        role: "ASSISTANT",
        content: "Listo.",
        createdAt: "y",
        artifacts: [
          {
            id: 11,
            messageId: 2,
            filename: "reporte.html",
            format: "html",
            mimeType: "text/html;charset=UTF-8",
            sizeBytes: 1024,
          },
        ],
      },
    ]);
    mockedDownloadArtifact.mockResolvedValue(
      new Blob(["<html><body>Reporte</body></html>"], { type: "text/html" }),
    );
    Object.defineProperty(URL, "createObjectURL", {
      value: vi.fn(() => "blob:reporte"),
      configurable: true,
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      value: vi.fn(),
      configurable: true,
    });
    const fakeWindow = {
      opener: {} as unknown,
      location: { href: "" },
      close: vi.fn(),
    };
    const openSpy = vi
      .spyOn(window, "open")
      .mockImplementation(() => fakeWindow as unknown as Window);
    render(<AssistantDrawer />);

    await user.click(screen.getByRole("button", { name: "Abrir asistente" }));
    await waitFor(() =>
      expect(screen.getByLabelText("Conversación")).toBeInTheDocument(),
    );
    await user.selectOptions(screen.getByLabelText("Conversación"), "5");
    await user.click(
      await screen.findByRole("button", { name: "Abrir reporte.html" }),
    );

    await waitFor(() => expect(openSpy).toHaveBeenCalledWith("", "_blank"));
    expect(fakeWindow.location.href).toBe("blob:reporte");
  });

  it("keeps design proposal kind from SSE artifacts and reports preview errors", async () => {
    const user = userEvent.setup();
    mockedStreamChat.mockImplementation(async ({ onEvent }) => {
      onEvent({
        event: "artifact",
        data: JSON.stringify({
          id: 10,
          messageId: 6,
          filename: "propuesta-sucursales.html",
          format: "html",
          mimeType: "text/html;charset=UTF-8",
          sizeBytes: 2048,
          autoDownload: false,
          kind: "design_proposal",
        }),
      });
      onEvent({
        event: "message",
        data: JSON.stringify({ content: "Listo." }),
      });
      onEvent({
        event: "done",
        data: JSON.stringify({ conversationId: 5, messageId: 6 }),
      });
    });
    mockedDownloadArtifact.mockRejectedValue(new Error("boom"));
    const openSpy = vi.spyOn(window, "open");
    render(<AssistantDrawer />);

    await user.click(screen.getByRole("button", { name: "Abrir asistente" }));
    await user.type(screen.getByLabelText("Escribe tu pregunta"), "Propuesta");
    await user.click(screen.getByRole("button", { name: "Enviar" }));
    await user.click(
      await screen.findByRole("button", {
        name: "Abrir propuesta-sucursales.html",
      }),
    );

    expect(
      await screen.findByText(
        "No se pudo cargar la vista previa de la propuesta.",
      ),
    ).toBeInTheDocument();
    expect(openSpy).not.toHaveBeenCalled();
  });
});
