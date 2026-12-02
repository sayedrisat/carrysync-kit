import { useState } from "react";
import type { QrBatch } from "@carrysync/domain";

import { QrReveal } from "../../../../shared/motion";

interface QRDisplayProps {
  batch: QrBatch;
}

/** One QR code, drawn as large as the screen allows so another phone can read it. */
export default function QRDisplay({ batch }: QRDisplayProps) {
  const [copyStatus, setCopyStatus] = useState("");

  async function copyPayload() {
    try {
      await navigator.clipboard.writeText(batch.payload);
      setCopyStatus("Copied.");
    } catch {
      setCopyStatus("Copy failed. Select the text and copy it manually.");
    }
  }

  return (
    <div className="rounded-2xl bg-white text-gray-600">
      <QrReveal
        src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(batch.svg)}`}
        alt="CarrySync transfer QR"
        className="mx-auto w-full max-w-[26rem]"
      />

      {batch.total > 1 && (
        <p className="mt-2 text-center text-sm font-semibold">
          QR Code {batch.index + 1} of {batch.total}
        </p>
      )}

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-center font-semibold">
          Camera not working? Use text instead
        </summary>

        <textarea
          aria-label="QR payload"
          readOnly
          rows={4}
          value={batch.payload}
          onFocus={(event) => event.target.select()}
          className="mt-3 w-full resize-y rounded-lg border border-gray-300 bg-white p-2 font-mono text-[11px] text-gray-800"
        />

        <button
          type="button"
          onClick={() => void copyPayload()}
          className="mt-2 rounded-lg border border-gray-300 px-3 py-2 font-semibold text-gray-800 hover:bg-gray-100"
        >
          Copy text
        </button>

        {copyStatus && <span className="ml-3">{copyStatus}</span>}
      </details>
    </div>
  );
}
