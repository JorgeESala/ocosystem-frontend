import { useEffect, useRef, useState } from "react";
import { Drawer, DrawerHeader, DrawerItems } from "flowbite-react";
import { HiChatAlt2, HiPaperAirplane, HiPlus } from "react-icons/hi";
import { downloadArtifact } from "../api/assistant.api";
import { useAssistant } from "../api/useAssistant";
import type { AssistantArtifact } from "../types";
import DesignProposalPreviewModal from "./DesignProposalPreviewModal";

async function saveArtifactFile(artifact: AssistantArtifact): Promise<void> {
  const blob = await downloadArtifact(artifact.id);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = artifact.filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function AssistantDrawer() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [artifactError, setArtifactError] = useState<string | null>(null);
  const [busyArtifactId, setBusyArtifactId] = useState<number | null>(null);
  const [previewArtifact, setPreviewArtifact] =
    useState<AssistantArtifact | null>(null);
  const messagesRef = useRef<HTMLDivElement>(null);
  const autoDownloadedRef = useRef<Set<number>>(new Set());
  const activeDownloadRef = useRef(false);
  const {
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
  } = useAssistant();

  useEffect(() => {
    if (open) void refreshConversations();
  }, [open, refreshConversations]);

  useEffect(() => {
    const container = messagesRef.current;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages, status]);

  useEffect(() => {
    if (activeDownloadRef.current || busyArtifactId !== null) return;
    const pending = messages
      .flatMap((message) => message.artifacts ?? [])
      .filter(
        (artifact) =>
          artifact.autoDownload === true &&
          !autoDownloadedRef.current.has(artifact.id),
      );
    const artifact = pending[0];
    if (!artifact) return;
    for (const extra of pending.slice(1)) {
      autoDownloadedRef.current.add(extra.id);
    }
    autoDownloadedRef.current.add(artifact.id);
    activeDownloadRef.current = true;
    setArtifactError(null);
    setBusyArtifactId(artifact.id);
    void saveArtifactFile(artifact)
      .catch(() => {
        setArtifactError("No se pudo descargar el archivo. Intenta de nuevo.");
      })
      .finally(() => {
        activeDownloadRef.current = false;
        setBusyArtifactId(null);
      });
  }, [messages, busyArtifactId]);

  const handleSend = async (event?: React.FormEvent) => {
    event?.preventDefault();
    if (!draft.trim() || sending) return;
    const text = draft;
    setDraft("");
    setArtifactError(null);
    await send(text);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void handleSend();
    }
  };

  const handleConversationChange = (
    event: React.ChangeEvent<HTMLSelectElement>,
  ) => {
    setArtifactError(null);
    const value = event.target.value;
    if (value === "") {
      startNew();
      return;
    }
    void selectConversation(Number(value));
  };

  const handleDownload = async (artifact: AssistantArtifact) => {
    if (busyArtifactId !== null || activeDownloadRef.current) return;
    activeDownloadRef.current = true;
    setArtifactError(null);
    setBusyArtifactId(artifact.id);
    try {
      await saveArtifactFile(artifact);
    } catch {
      setArtifactError("No se pudo descargar el archivo. Intenta de nuevo.");
    } finally {
      activeDownloadRef.current = false;
      setBusyArtifactId(null);
    }
  };

  const handleOpen = async (artifact: AssistantArtifact) => {
    if (busyArtifactId !== null || activeDownloadRef.current) return;
    setArtifactError(null);
    if (artifact.kind === "design_proposal" && artifact.format === "html") {
      setPreviewArtifact(artifact);
      return;
    }
    const tab = window.open("", "_blank");
    if (!tab) {
      setArtifactError(
        "No se pudo abrir el archivo. Revisa si tu navegador bloqueó la ventana emergente.",
      );
      return;
    }
    tab.opener = null;
    activeDownloadRef.current = true;
    setBusyArtifactId(artifact.id);
    try {
      const blob = await downloadArtifact(artifact.id);
      const url = URL.createObjectURL(blob);
      tab.location.href = url;
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      tab.close();
      setArtifactError("No se pudo abrir el archivo. Intenta de nuevo.");
    } finally {
      activeDownloadRef.current = false;
      setBusyArtifactId(null);
    }
  };

  return (
    <>
      <button
        type="button"
        aria-label="Abrir asistente"
        onClick={() => setOpen(true)}
        className="fixed right-5 bottom-5 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg hover:bg-blue-500"
      >
        <HiChatAlt2 className="h-6 w-6" />
      </button>
      <Drawer
        open={open}
        onClose={() => {
          if (previewArtifact) {
            setPreviewArtifact(null);
          } else {
            setOpen(false);
          }
        }}
        position="right"
        className="w-full max-w-md bg-gray-900 text-gray-100"
      >
        <DrawerHeader
          title="Asistente OCOSYSTEM"
          className="[&_h5]:text-gray-100"
        />
        <DrawerItems className="flex h-full flex-col gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setArtifactError(null);
                startNew();
              }}
              className="flex items-center gap-1 rounded-lg border border-slate-600 px-3 py-1.5 text-xs font-medium hover:bg-slate-700"
            >
              <HiPlus className="h-4 w-4" /> Nuevo chat
            </button>
            <select
              aria-label="Conversación"
              value={activeConversationId ?? ""}
              onChange={handleConversationChange}
              className="min-w-0 flex-1 rounded-lg border border-slate-600 bg-slate-800 px-2 py-1.5 text-xs text-gray-100"
            >
              <option value="">Nueva conversación</option>
              {conversations.map((conversation) => (
                <option key={conversation.id} value={conversation.id}>
                  {conversation.title}
                </option>
              ))}
            </select>
          </div>
          <div
            ref={messagesRef}
            aria-live="polite"
            className="flex-1 space-y-3 overflow-y-auto rounded-lg bg-gray-800/60 p-3"
            style={{ minHeight: "12rem", maxHeight: "calc(100vh - 19rem)" }}
          >
            {messages.length === 0 && (
              <p className="text-sm text-gray-400">
                Pregúntame sobre los datos del negocio. Por ejemplo: «¿Cómo
                estuvo este año comparado con el año pasado según pollo
                vendido?».
              </p>
            )}
            {messages.map((message) => (
              <div
                key={message.id}
                className={
                  message.role === "USER"
                    ? "flex justify-end"
                    : "flex flex-col items-start gap-2"
                }
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap ${
                    message.role === "USER"
                      ? "bg-blue-600 text-white"
                      : message.error
                        ? "bg-red-900/40 text-red-100"
                        : "bg-slate-700 text-gray-100"
                  }`}
                >
                  {message.pending ? (
                    <span className="inline-flex items-center gap-2 text-gray-300">
                      <span
                        aria-hidden="true"
                        className="h-3 w-3 animate-spin rounded-full border-2 border-gray-400 border-t-transparent"
                      />
                      {message.content || "Pensando…"}
                    </span>
                  ) : (
                    message.content
                  )}
                </div>
                {message.artifacts && message.artifacts.length > 0 && (
                  <div className="flex w-full max-w-[85%] flex-col gap-2">
                    {message.artifacts.map((artifact) => (
                      <div
                        key={artifact.id}
                        data-testid="assistant-artifact"
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-gray-100">
                            {artifact.filename}
                          </p>
                          <p className="text-[11px] text-gray-400 uppercase">
                            {artifact.kind === "design_proposal"
                              ? `Propuesta · ${artifact.format}`
                              : artifact.format}{" "}
                            ·{" "}
                            {Math.max(
                              1,
                              Math.round((artifact.sizeBytes || 0) / 1024),
                            )}{" "}
                            KB
                          </p>
                        </div>
                        <div className="flex shrink-0 gap-1">
                          {(artifact.format === "pdf" ||
                            artifact.format === "html") && (
                            <button
                              type="button"
                              aria-label={`Abrir ${artifact.filename}`}
                              disabled={busyArtifactId !== null}
                              onClick={() => void handleOpen(artifact)}
                              className="rounded border border-slate-500 px-2 py-1 text-gray-200 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              Abrir
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label={`Descargar ${artifact.filename}`}
                            disabled={busyArtifactId !== null}
                            onClick={() => void handleDownload(artifact)}
                            className="rounded bg-blue-600 px-2 py-1 text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            Descargar
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {sending && status && (
              <p className="text-xs text-gray-400 italic">{status}</p>
            )}
          </div>
          {error && (
            <p
              role="alert"
              className="rounded-lg bg-red-900/40 px-3 py-2 text-xs text-red-200"
            >
              {error}
            </p>
          )}
          {artifactError && (
            <p
              role="alert"
              className="rounded-lg bg-red-900/40 px-3 py-2 text-xs text-red-200"
            >
              {artifactError}
            </p>
          )}
          <form onSubmit={handleSend} className="flex items-end gap-2">
            <textarea
              aria-label="Escribe tu pregunta"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleKeyDown}
              rows={2}
              maxLength={2000}
              placeholder="Ej. ¿Cómo estuvo este año comparado con el año pasado según pollo vendido?"
              className="min-h-[2.75rem] flex-1 resize-none rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-gray-100 placeholder:text-gray-500 focus:border-blue-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !draft.trim()}
              aria-label="Enviar"
              className="flex h-10 items-center gap-1 rounded-lg bg-blue-600 px-3 text-sm font-medium text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <HiPaperAirplane className="h-4 w-4" />
              Enviar
            </button>
            {sending && (
              <button
                type="button"
                onClick={stop}
                className="flex h-10 items-center rounded-lg border border-slate-500 px-3 text-sm font-medium text-gray-200 hover:bg-slate-700"
              >
                Detener
              </button>
            )}
          </form>
          <p className="text-[11px] text-gray-400">
            Solo consultas de lectura · Solo administradores
          </p>
        </DrawerItems>
      </Drawer>
      {previewArtifact && (
        <DesignProposalPreviewModal
          artifact={previewArtifact}
          onClose={() => setPreviewArtifact(null)}
        />
      )}
    </>
  );
}
