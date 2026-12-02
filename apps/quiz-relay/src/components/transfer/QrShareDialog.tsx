import { useEffect, useRef, useState } from "react";
import type { QrBatch } from "@carrysync/domain";

import { errorText } from "../../lib/errors";
import QRDisplay from "./QRDisplay";

export interface ShareRequest {
  title: string;
  subtitle: string;
  hint: string;
  load: () => Promise<QrBatch[]>;
}

interface QrShareDialogProps {
  request: ShareRequest;
  onClose: () => void;
}

export default function QrShareDialog({ request, onClose }: QrShareDialogProps) {
  const [batches, setBatches] = useState<QrBatch[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let active = true;

    request.load().then(
      (result) => {
        if (active) setBatches(result);
      },
      (cause: unknown) => {
        if (active) setError(errorText(cause));
      },
    );

    return () => {
      active = false;
    };
  }, [request]);

  useEffect(() => {
    const opener = document.activeElement;
    closeRef.current?.focus();

    return () => {
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="qr-modal-title"
        className="max-h-[94vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 id="qr-modal-title" className="text-xl font-bold text-[var(--text)]">
              {request.title}
            </h2>

            <p className="mt-1 break-words text-sm text-[var(--muted)]">
              {request.subtitle}
            </p>
          </div>

          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-2 text-sm font-semibold text-[var(--muted)] hover:bg-[var(--hover)]"
          >
            Close
          </button>
        </div>

        {error ? (
          <p role="alert" className="mt-6 rounded-xl bg-red-100 p-4 text-sm text-red-700">
            {error}
          </p>
        ) : batches === null ? (
          <div className="flex flex-col items-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-[var(--border)] border-t-[var(--primary)]" />
            <p className="mt-4 text-sm text-[var(--muted)]">Generating QR code...</p>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <p className="text-center text-sm text-[var(--muted)]">{request.hint}</p>

            {batches.map((batch) => (
              <QRDisplay key={batch.index} batch={batch} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
