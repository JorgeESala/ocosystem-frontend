export interface AssistantConversation {
  id: number;
  title: string;
  updatedAt: string;
}

export interface AssistantArtifact {
  id: number;
  messageId: number | null;
  filename: string;
  format: string;
  mimeType: string;
  sizeBytes: number;
  autoDownload?: boolean;
}

export interface AssistantMessage {
  id: number;
  role: "USER" | "ASSISTANT";
  content: string;
  createdAt: string;
  artifacts?: AssistantArtifact[];
}

export interface AssistantUiMessage {
  id: number;
  role: "USER" | "ASSISTANT";
  content: string;
  pending?: boolean;
  error?: boolean;
  artifacts?: AssistantArtifact[];
}

export interface AssistantStreamEvent {
  event: string;
  data: string;
}
