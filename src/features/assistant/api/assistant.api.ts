import { fetchEventSource } from "@microsoft/fetch-event-source";
import { API_URL, http } from "@/shared/api/http";
import { triggerUnauthorized } from "@/shared/auth/unauthorized";
import type {
  AssistantConversation,
  AssistantMessage,
  AssistantStreamEvent,
} from "../types";

const PUBLIC_HEADERS = { "X-Business-Code": "public" };

export async function listConversations(): Promise<AssistantConversation[]> {
  const { data } = await http.get<AssistantConversation[]>(
    "/api/v1/assistant/conversations",
    { headers: PUBLIC_HEADERS },
  );
  return data;
}

export async function listMessages(
  conversationId: number,
): Promise<AssistantMessage[]> {
  const { data } = await http.get<AssistantMessage[]>(
    `/api/v1/assistant/conversations/${conversationId}/messages`,
    { headers: PUBLIC_HEADERS },
  );
  return data;
}

export async function downloadArtifact(artifactId: number): Promise<Blob> {
  const { data } = await http.get<Blob>(
    `/api/v1/assistant/artifacts/${artifactId}/download`,
    { responseType: "blob", headers: PUBLIC_HEADERS },
  );
  return data;
}

export interface StreamChatParams {
  conversationId?: number | null;
  message: string;
  signal?: AbortSignal;
  onEvent: (event: AssistantStreamEvent) => void;
}

export async function streamChat({
  conversationId,
  message,
  signal,
  onEvent,
}: StreamChatParams): Promise<void> {
  const token = localStorage.getItem("token");
  await fetchEventSource(`${API_URL}/api/v1/assistant/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "text/event-stream",
      Authorization: `Bearer ${token ?? ""}`,
      "X-Business-Code": "public",
    },
    body: JSON.stringify({ conversationId: conversationId ?? null, message }),
    signal,
    openWhenHidden: true,
    onopen: async (response) => {
      if (response.ok) return;
      if (response.status === 401) {
        triggerUnauthorized();
        throw new Error("Tu sesión expiró. Inicia sesión de nuevo.");
      }
      if (response.status === 403) {
        throw new Error("Solo administradores pueden usar el asistente.");
      }
      if (response.status === 400) {
        throw new Error("El mensaje no es válido.");
      }
      throw new Error("No se pudo conectar con el asistente.");
    },
    onmessage: (event) => {
      if (!event.event) return;
      onEvent({ event: event.event, data: event.data ?? "" });
    },
    onerror: (error) => {
      throw error instanceof Error
        ? error
        : new Error("No se pudo conectar con el asistente.");
    },
  });
}
