import { useEffect, useState } from "react";
import { Modal, ModalBody, ModalHeader } from "flowbite-react";
import { downloadArtifact } from "../api/assistant.api";
import type { AssistantArtifact } from "../types";

interface DesignProposalPreviewModalProps {
  artifact: AssistantArtifact;
  onClose: () => void;
}

const STRICT_CSP =
  "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; script-src 'none'; connect-src 'none'; form-action 'none'; base-uri 'none'";

function preparePreviewHtml(raw: string): string {
  const withoutRefresh = raw.replace(
    /<meta[^>]+http-equiv\s*=\s*["']?refresh[^>]*>/gi,
    "",
  );
  const cspMeta = `<meta http-equiv="Content-Security-Policy" content="${STRICT_CSP}">`;
  if (/<head[^>]*>/i.test(withoutRefresh)) {
    return withoutRefresh.replace(
      /<head[^>]*>/i,
      (match) => `${match}${cspMeta}`,
    );
  }
  if (/<html[^>]*>/i.test(withoutRefresh)) {
    return withoutRefresh.replace(
      /<html[^>]*>/i,
      (match) => `${match}<head>${cspMeta}</head>`,
    );
  }
  return `<!DOCTYPE html><html><head><meta charset="utf-8">${cspMeta}</head><body>${withoutRefresh}</body></html>`;
}

function readBlobText(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () =>
      reject(reader.error ?? new Error("No se pudo leer la vista previa."));
    reader.readAsText(blob);
  });
}

export default function DesignProposalPreviewModal({
  artifact,
  onClose,
}: DesignProposalPreviewModalProps) {
  const [html, setHtml] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setHtml(null);
    setError(null);
    void downloadArtifact(artifact.id)
      .then(readBlobText)
      .then((content) => {
        if (active) {
          setHtml(preparePreviewHtml(content));
        }
      })
      .catch(() => {
        if (active) {
          setError("No se pudo cargar la vista previa de la propuesta.");
        }
      });
    return () => {
      active = false;
    };
  }, [artifact.id, reloadKey]);

  return (
    <Modal show={true} onClose={onClose} size="5xl" popup dismissible>
      <ModalHeader>{artifact.filename}</ModalHeader>
      <ModalBody className="bg-slate-900 p-0 text-gray-100">
        <div className="flex items-center justify-between gap-3 border-b border-slate-700 px-4 py-3">
          <p className="text-[11px] text-gray-400">
            Propuesta visual aislada · sin scripts ni conexiones externas
          </p>
          <button
            type="button"
            aria-label="Cerrar vista previa"
            onClick={onClose}
            className="shrink-0 rounded border border-slate-500 px-3 py-1.5 text-xs text-gray-200 hover:bg-slate-700"
          >
            Cerrar
          </button>
        </div>
        <div className="p-3">
          {error && (
            <div className="space-y-2">
              <p
                role="alert"
                className="rounded-lg bg-red-900/40 px-3 py-2 text-xs text-red-200"
              >
                {error}
              </p>
              <button
                type="button"
                onClick={() => setReloadKey((value) => value + 1)}
                className="rounded border border-slate-500 px-3 py-1.5 text-xs text-gray-200 hover:bg-slate-700"
              >
                Reintentar
              </button>
            </div>
          )}
          {!error && html === null && (
            <p
              role="status"
              className="px-2 py-6 text-center text-xs text-gray-400"
            >
              Cargando vista previa…
            </p>
          )}
          {html !== null && (
            <iframe
              title={`Vista previa de ${artifact.filename}`}
              sandbox=""
              srcDoc={html}
              className="h-[75vh] w-full rounded border border-slate-700 bg-white"
            />
          )}
        </div>
      </ModalBody>
    </Modal>
  );
}
