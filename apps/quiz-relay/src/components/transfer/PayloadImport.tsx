import { useState, type FormEvent } from "react";
import type { QuizImportPreview } from "@carrysync/domain/quiz-relay";

import { errorText } from "../../lib/errors";
import { getQuizRelay } from "../../services/carrysync";
import ImportPreview from "./ImportPreview";

interface PayloadImportProps {
  onImported?: (preview: QuizImportPreview) => void;
}

export default function PayloadImport({
  onImported,
}: PayloadImportProps) {
  const [payload, setPayload] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [review, setReview] = useState<{
    payload: string;
    preview: QuizImportPreview;
  } | null>(null);

  async function handleReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const cleanPayload = payload.trim();

    if (!cleanPayload) {
      setStatus("Please paste a QR payload first.");
      return;
    }

    setBusy(true);
    setStatus("");

    try {
      const { service } = await getQuizRelay();
      const preview = await service.previewImport(cleanPayload);

      setReview({
        payload: cleanPayload,
        preview,
      });

      setStatus("Import review ready.");
    } catch (error) {
      setReview(null);
      setStatus(errorText(error));
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmImport() {
    if (!review || payload.trim() !== review.payload) {
      setReview(null);
      setStatus("Payload changed. Please review it again.");
      return;
    }

    setBusy(true);
    setStatus("");

    try {
      const { service } = await getQuizRelay();
      const result = await service.importPayload(review.payload);

      setStatus(
        `${result.added} added, ${result.duplicates} duplicate(s), ${result.total} total`,
      );

      setReview(null);
      setPayload("");
      onImported?.(review.preview);
    } catch (error) {
      setStatus(errorText(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
      <div className="mb-4">
        <h2 className="text-lg font-bold">
          Paste a code
        </h2>
        <p className="mt-1 text-[15px] text-[var(--muted)]">
          No camera? Paste the text of a QuizRelay QR code to review and import it.
        </p>
      </div>

      <form onSubmit={handleReview} className="space-y-3">
        <label
          htmlFor="quiz-payload"
          className="block text-sm font-semibold"
        >
          Code as text
        </label>

        <textarea
          id="quiz-payload"
          aria-label="QR payload"
          value={payload}
          readOnly={busy}
          onChange={(event) => {
            setPayload(event.target.value);
            setReview(null);
            setStatus("");
          }}
          rows={4}
          placeholder="Text from the other phone"
          className="field resize-y font-mono !text-xs"
        />

        <button
          type="submit"
          disabled={busy}
          className="btn-primary rounded-xl px-5 py-3 text-[15px] font-bold"
        >
          {busy ? "Reviewing..." : "Review import"}
        </button>
      </form>

      {review && (
        <ImportPreview preview={review.preview}>
          <button
            type="button"
            disabled={busy || !review.preview.canImport}
            onClick={() => void handleConfirmImport()}
            className="btn-primary rounded-xl px-5 py-3 text-[15px] font-bold"
          >
            {busy ? "Importing..." : "Confirm import"}
          </button>
        </ImportPreview>
      )}

      {status && (
        <p
          role="status"
          className="mt-4 rounded-xl bg-[var(--soft-surface)] px-4 py-3 text-[15px] font-medium"
        >
          {status}
        </p>
      )}
    </section>
  );
}
