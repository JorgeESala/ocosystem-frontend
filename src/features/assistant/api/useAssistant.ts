import { useCallback, useEffect, useRef, useState } from "react";
import { listConversations, listMessages, streamChat } from "./assistant.api";
import type {
  AssistantArtifact,
  AssistantConversation,
  AssistantUiMessage,
} from "../types";

function parsePayload<T>(data: string): T | null {
  try {
    return JSON.parse(data) as T;
  } catch {
    return null;
  }
}

export function useAssistant() {
  const [conversations, setConversations] = useState<AssistantConversation[]>(
    [],
  );
  const [activeConversationId, setActiveConversationId] = useState<
    number | null
  >(null);
  const [messages, setMessages] = useState<AssistantUiMessage[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const activeIdRef = useRef<number | null>(null);
  const nextLocalId = useRef(-1);

  useEffect(
    () => () => {
      controllerRef.current?.abort();
    },
    [],
  );

  const stop = useCallback(() => {
    controllerRef.current?.abort();
  }, []);

  const refreshConversations = useCallback(async () => {
    try {
      const data = await listConversations();
      setConversations(Array.isArray(data) ? data : []);
    } catch {
      // La lista de conversaciones no es crítica para poder chatear.
    }
  }, []);

  const startNew = useCallback(() => {
    controllerRef.current?.abort();
    activeIdRef.current = null;
    setActiveConversationId(null);
    setMessages([]);
    setStatus(null);
    setError(null);
    setSending(false);
  }, []);

  const selectConversation = useCallback(async (conversationId: number) => {
    controllerRef.current?.abort();
    activeIdRef.current = conversationId;
    setActiveConversationId(conversationId);
    setStatus(null);
    setError(null);
    setSending(false);
    try {
      const history = await listMessages(conversationId);
      setMessages(
        (Array.isArray(history) ? history : []).map((message) => ({
          id: message.id,
          role: message.role === "USER" ? "USER" : "ASSISTANT",
          content: message.content,
          artifacts: (message.artifacts ?? []).map((artifact) => ({
            ...artifact,
            autoDownload: false,
            kind:
              artifact.kind === "design_proposal"
                ? "design_proposal"
                : "report",
          })),
        })),
      );
    } catch {
      setMessages([]);
      setError("No se pudo cargar la conversación.");
    }
  }, []);

  const send = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || sending) return;
      setError(null);
      setStatus("Analizando tu pregunta…");
      setSending(true);

      const assistantLocalId = nextLocalId.current--;
      const userLocalId = nextLocalId.current--;
      setMessages((prev) => [
        ...prev,
        { id: userLocalId, role: "USER", content: trimmed },
        { id: assistantLocalId, role: "ASSISTANT", content: "", pending: true },
      ]);

      const controller = new AbortController();
      controllerRef.current = controller;
      let receivedDone = false;

      try {
        await streamChat({
          conversationId: activeIdRef.current,
          message: trimmed,
          signal: controller.signal,
          onEvent: ({ event, data }) => {
            if (event === "status") {
              const payload = parsePayload<{ message?: string }>(data);
              if (payload?.message) setStatus(payload.message);
            } else if (event === "message") {
              const payload = parsePayload<{ content?: string }>(data);
              const content = payload?.content ?? "";
              setMessages((prev) =>
                prev.map((message) =>
                  message.id === assistantLocalId
                    ? { ...message, content, pending: false }
                    : message,
                ),
              );
            } else if (event === "error") {
              const payload = parsePayload<{ message?: string }>(data);
              const message =
                payload?.message ?? "Ocurrió un error al procesar tu pregunta.";
              setMessages((prev) =>
                prev.map((item) =>
                  item.id === assistantLocalId
                    ? { ...item, content: message, pending: false, error: true }
                    : item,
                ),
              );
            } else if (event === "artifact") {
              const payload = parsePayload<AssistantArtifact>(data);
              if (
                payload &&
                typeof payload.id === "number" &&
                typeof payload.filename === "string" &&
                typeof payload.sizeBytes === "number"
              ) {
                const artifact: AssistantArtifact = {
                  ...payload,
                  autoDownload: payload.autoDownload === true,
                  kind:
                    payload.kind === "design_proposal"
                      ? "design_proposal"
                      : "report",
                };
                setMessages((prev) =>
                  prev.map((message) => {
                    if (message.id !== assistantLocalId) return message;
                    const existing = message.artifacts ?? [];
                    return {
                      ...message,
                      artifacts: existing.some(
                        (item) => item.id === artifact.id,
                      )
                        ? existing.map((item) =>
                            item.id === artifact.id ? artifact : item,
                          )
                        : [...existing, artifact],
                    };
                  }),
                );
              }
            } else if (event === "done") {
              const payload = parsePayload<{ conversationId?: number }>(data);
              receivedDone = true;
              if (payload?.conversationId) {
                activeIdRef.current = payload.conversationId;
                setActiveConversationId(payload.conversationId);
              }
              setMessages((prev) =>
                prev.map((message) =>
                  message.pending
                    ? {
                        ...message,
                        pending: false,
                        content:
                          message.content ||
                          "No se recibió respuesta del asistente.",
                        error: !message.content,
                      }
                    : message,
                ),
              );
            }
          },
        });
        if (!receivedDone && !controller.signal.aborted) {
          setMessages((prev) =>
            prev.map((message) =>
              message.id === assistantLocalId && message.pending
                ? {
                    ...message,
                    content: "No se recibió respuesta del asistente.",
                    pending: false,
                    error: true,
                  }
                : message,
            ),
          );
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        const message =
          err instanceof Error
            ? err.message
            : "No se pudo conectar con el asistente.";
        setMessages((prev) =>
          prev.map((item) =>
            item.id === assistantLocalId
              ? { ...item, content: message, pending: false, error: true }
              : item,
          ),
        );
      } finally {
        if (controllerRef.current === controller) {
          controllerRef.current = null;
        }
        setMessages((prev) =>
          prev.map((message) =>
            message.id === assistantLocalId && message.pending
              ? {
                  ...message,
                  pending: false,
                  content: message.content || "Respuesta detenida.",
                }
              : message,
          ),
        );
        setStatus(null);
        setSending(false);
        void refreshConversations();
      }
    },
    [refreshConversations, sending],
  );

  return {
    conversations,
    activeConversationId,
    messages,
    status,
    sending,
    error,
    refreshConversations,
    startNew,
    selectConversation,
    send,
    stop,
  };
}
