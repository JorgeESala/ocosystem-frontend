import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("../api/assistant.api", () => ({
  listConversations: vi.fn(),
  listMessages: vi.fn(),
  streamChat: vi.fn(),
}));

import AssistantDrawer from "../components/AssistantDrawer";
import {
  listConversations,
  listMessages,
  streamChat,
} from "../api/assistant.api";

const mockedListConversations = vi.mocked(listConversations);
const mockedListMessages = vi.mocked(listMessages);
const mockedStreamChat = vi.mocked(streamChat);

beforeEach(() => {
  vi.clearAllMocks();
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
});
