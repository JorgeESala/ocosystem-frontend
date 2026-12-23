export interface AssistantConversation {
  id: number;
  title: string;
  updatedAt: string;
}

export interface AssistantMessage {
  id: number;
  role: "USER" | "ASSISTANT";
  content: string;
  createdAt: string;
}

export interface AssistantUiMessage {
  id: number;
  role: "USER" | "ASSISTANT";
  content: string;
  pending?: boolean;
  error?: boolean;
}

export interface AssistantStreamEvent {
  event: string;
  data: string;
}
