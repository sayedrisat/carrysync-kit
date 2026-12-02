import { useEffect, useState } from "react";
import type { QrBatch } from "@carrysync/domain";

import { Loader, Sheet } from "../../../../shared/motion";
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

  return (
    <Sheet labelledBy="qr-sheet-title" onClose={onClose} className="sm:max-w-lg">
      {(close) => (
        <>
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 id="qr-sheet-title" className="text-2xl font-extrabold">
                {request.title}
              </h2>
              <p className="mt-1 break-words text-[15px] font-medium text-[var(--muted)]">
                {request.subtitle}
              </p>
            </div>

            <button
              type="button"
              onClick={close}
              className="btn-quiet rounded-xl px-4 py-2.5 text-sm font-bold"
            >
              Close
            </button>
          </div>

          {error ? (
            <p role="alert" className="mt-6 rounded-xl bg-[var(--bad-soft)] p-4 text-[15px] font-medium text-[var(--bad)]">
              {error}
            </p>
          ) : batches === null ? (
            <div className="grid place-items-center py-16">
              <Loader label="Making the QR code" />
            </div>
          ) : (
            <div className="mt-5 space-y-5">
              {batches.map((batch) => (
                <QRDisplay key={batch.index} batch={batch} />
              ))}
              <p className="text-center text-[15px] text-[var(--muted)]">{request.hint}</p>
            </div>
          )}
        </>
      )}
    </Sheet>
  );
}
