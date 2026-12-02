
import type { TransferState } from "@carrysync/camera";
import { useEffect, useRef, useState } from "react";
import { describeError } from "@carrysync/domain";

import { ArrowDownLeft, ArrowUpRight, Check, QrCode } from "../../../../../shared/icons";
import { Loader } from "../../../../../shared/motion";
import EmptyState from "../../ui/EmptyState";
import { Segmented } from "../../ui/Segmented";
import { useInventory } from "../../../hooks/useInventory";
import QrDisplay from "./components/QrDisplay";
import QrScanner from "./components/QrScanner";
import ImportReview from "./components/ImportReview";
import TransferStatus from "./components/TransferStatus";

interface QrBatch {
  svg: string;
  payload: string;
  index: number;
  total: number;
  bytes: number;
  eventCount: number;
}

type StatusType = "success" | "error" | "info";

type ImportPreview = Awaited<
  ReturnType<
    NonNullable<
      ReturnType<typeof useInventory>["service"]
    >["previewImport"]
  >
>;

export default function SyncPage() {
  const { service, history, loading, error } = useInventory();

  // Phones show one side at a time; large screens show both.
  const [side, setSide] = useState<"send" | "receive">("send");
  const qrRef = useRef<HTMLElement>(null);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [qrCodes, setQrCodes] = useState<QrBatch[]>([]);
  const [activeQr, setActiveQr] = useState(0);

  const [scannerText, setScannerText] = useState("");
  const [preview, setPreview] = useState<
    (ImportPreview & { payload: string }) | null
  >(null);

  // Prevent outdated async previews from being used.
  const reviewRevision = useRef(0);

  const [exporting, setExporting] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [importing, setImporting] = useState(false);

  const [status, setStatus] = useState("");
  const [statusType, setStatusType] = useState<StatusType>("info");

  // Bring the finished code into view: it is the reason the button was pressed.
  useEffect(() => {
    if (qrCodes.length > 0) {
      qrRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [qrCodes]);

  const showStatus = (
    message: string,
    type: StatusType = "info"
  ) => {
    setStatus(message);
    setStatusType(type);
  };

  // Invalidate the preview whenever the payload changes.
  const handleScannerTextChange = (text: string) => {
    reviewRevision.current += 1;

    setScannerText(text);
    setPreview(null);
    setReviewing(false);

    if (preview || reviewing) {
      showStatus(
        "Payload changed. Review it again before importing."
      );
    }
  };

  const toggleMovement = (eventId: string) => {
    setSelectedIds((current) =>
      current.includes(eventId)
        ? current.filter((id) => id !== eventId)
        : [...current, eventId]
    );
  };

  // Generate QR codes for selected movements.
  const handleExport = async () => {
    if (!service || selectedIds.length === 0) {
      showStatus("Select at least one movement to export.", "error");
      return;
    }

    try {
      setExporting(true);
      setQrCodes([]);
      setActiveQr(0);

      const batches = await service.prepareExport(selectedIds);

      setQrCodes(batches);

      showStatus(
        batches.length === 1
          ? "QR code ready. Let the other phone scan it."
          : `${batches.length} QR codes ready. Let the other phone scan each one.`,
        "success"
      );
    } catch (err) {
      showStatus(describeError(err).message, "error");
    } finally {
      setExporting(false);
    }
  };

  // Review the incoming QR payload before importing.
  const handleReview = async () => {
    if (!service || !scannerText.trim()) {
      showStatus("Enter a QR payload first.", "error");
      return;
    }

    const payload = scannerText.trim();
    const revision = ++reviewRevision.current;

    try {
      setReviewing(true);
      setPreview(null);

      const result = await service.previewImport(payload);

      // Ignore results from an outdated review request.
      if (revision !== reviewRevision.current) return;

      setPreview({ ...result, payload });

      showStatus(
        "Check the changes, then confirm.",
        "success"
      );
    } catch (err) {
      if (revision === reviewRevision.current) {
        showStatus(describeError(err).message, "error");
      }
    } finally {
      if (revision === reviewRevision.current) {
        setReviewing(false);
      }
    }
  };

  // Import only the exact payload that was reviewed.
  const handleImport = async () => {
    if (
      !service ||
      !preview?.canImport ||
      preview.payload !== scannerText.trim()
    ) {
      showStatus(
        "Please review the current payload before importing.",
        "error"
      );
      return;
    }

    try {
      setImporting(true);

      const result = await service.importPayload(preview.payload);

      reviewRevision.current += 1;
      setPreview(null);
      setScannerText("");

      showStatus(
        `Import complete. ${result.added} movement(s) added.`,
        "success"
      );
    } catch (err) {
      showStatus(describeError(err).message, "error");
    } finally {
      setImporting(false);
    }
  };

  // Cancel the current import review.
  const clearImport = () => {
    reviewRevision.current += 1;

    setPreview(null);
    setScannerText("");
    setReviewing(false);

    showStatus("Import review cancelled.", "info");
  };

  // Handle imports completed directly through the camera scanner.
  const handleCameraImported = (result: TransferState) => {
    reviewRevision.current += 1;

    setPreview(null);
    setScannerText("");
    setReviewing(false);

    if (result.state === "imported") {
      showStatus(
        `Import complete. ${result.result.added} movement(s) added.`,
        "success"
      );
    } else if (result.state === "duplicate") {
      showStatus(
        "These movements were already imported.",
        "info"
      );
    }
  };

  if (loading) {
    return (
      <div className="grid min-h-[320px] place-items-center">
        <Loader label="Opening QR Sync" />
      </div>
    );
  }

  if (!service) {
    return (
      <div role="alert" className="rounded-2xl bg-[var(--out-soft)] p-5 text-[15px] font-medium text-[var(--out)]">
        {error || "CarrySync service is unavailable."}
      </div>
    );
  }

  const card =
    "rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6";
  const pager =
    "btn-quiet rounded-xl px-4 py-2.5 text-sm font-semibold";

  const allSelected =
    history.length > 0 &&
    history.every((movement) =>
      selectedIds.includes(movement.eventId)
    );

  const activeCode = qrCodes[activeQr];

  return (
    <div className="mx-auto max-w-[1200px] space-y-5">
      <div className="lg:hidden">
        <Segmented
          label="Send or receive"
          value={side}
          onChange={setSide}
          options={[
            { value: "send", label: <><ArrowUpRight size={15} /> Send</> },
            { value: "receive", label: <><ArrowDownLeft size={15} /> Receive</> },
          ]}
        />
      </div>

      <TransferStatus message={status} type={statusType} />

      {preview && (
        <ImportReview
          preview={preview}
          onConfirm={handleImport}
          onCancel={clearImport}
          importing={importing}
        />
      )}

      <div className="stagger grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        {/* Send */}
        <div className={`min-w-0 space-y-5 ${side === "send" ? "" : "max-lg:hidden"}`}>
          {activeCode && (
            <section ref={qrRef} className={card}>
              <QrDisplay key={activeCode.payload} qr={activeCode} />

              {qrCodes.length > 1 && (
                <div className="mt-5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={activeQr === 0}
                    onClick={() => setActiveQr((current) => current - 1)}
                    className={pager}
                  >
                    Previous
                  </button>
                  <span className="font-module text-xl">
                    {activeQr + 1}/{qrCodes.length}
                  </span>
                  <button
                    type="button"
                    disabled={activeQr === qrCodes.length - 1}
                    onClick={() => setActiveQr((current) => current + 1)}
                    className={pager}
                  >
                    Next
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setQrCodes([]);
                  setSelectedIds([]);
                  setActiveQr(0);
                  showStatus("");
                }}
                className="mx-auto mt-4 block rounded-lg px-3 py-2 text-sm font-semibold text-[var(--muted)] hover:bg-[var(--hover)]"
              >
                Done, clear this code
              </button>
            </section>
          )}

          <section className={card}>
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-lg font-bold">Choose what to send</h3>

              {history.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setSelectedIds(
                      allSelected
                        ? []
                        : history.map((movement) => movement.eventId)
                    )
                  }
                  className="-mr-2 shrink-0 rounded-lg px-2 py-1.5 text-sm font-semibold text-[var(--primary)] hover:bg-[var(--hover)]"
                >
                  {allSelected ? "Clear all" : "Select all"}
                </button>
              )}
            </div>

            {history.length === 0 ? (
              <EmptyState icon="QrCode" title="Nothing to send yet" hint="Record a movement first, then share it here." />
            ) : (
              <div className="-mx-1 mt-3 max-h-80 space-y-2 overflow-y-auto p-1">
                {history.map((movement) => {
                  const selected = selectedIds.includes(movement.eventId);

                  return (
                    <label
                      key={movement.eventId}
                      className={`relative flex items-center gap-3.5 rounded-xl border-[1.5px] p-3.5 transition-colors duration-150 has-focus-visible:outline-3 has-focus-visible:outline-[var(--spark-deep)] ${
                        selected
                          ? "border-[var(--primary)] bg-[var(--soft-surface)]"
                          : "border-[var(--border)] hover:bg-[var(--hover)]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => toggleMovement(movement.eventId)}
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      />
                      <span
                        aria-hidden="true"
                        className={`grid h-6 w-6 shrink-0 place-items-center rounded-md border-[1.5px] ${
                          selected
                            ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--on-primary)]"
                            : "border-[var(--muted)]"
                        }`}
                      >
                        {selected && <Check size={15} className="swap-in" />}
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-semibold">
                          {movement.productLabel}
                        </span>
                        <span className="mt-0.5 block text-[13px] text-[var(--muted)]">
                          {new Date(movement.createdAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}
                        </span>
                      </span>

                      <strong className={`shrink-0 font-display text-lg tabular-nums ${movement.direction === "in" ? "text-[var(--in)]" : "text-[var(--out)]"}`}>
                        {movement.direction === "in" ? "+" : "−"}
                        {movement.quantity}
                      </strong>
                    </label>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              onClick={handleExport}
              disabled={selectedIds.length === 0 || exporting}
              className="btn-primary mt-5 inline-flex w-full items-center justify-center gap-2.5 rounded-xl px-5 py-3.5 text-[15px] font-bold"
            >
              <QrCode size={20} />
              {exporting ? "Making the code..." : `Generate QR (${selectedIds.length})`}
            </button>
          </section>
        </div>

        {/* Receive */}
        <div className={`min-w-0 ${side === "receive" ? "" : "max-lg:hidden"}`}>
          <QrScanner
            value={scannerText}
            onChange={handleScannerTextChange}
            onReview={handleReview}
            reviewing={reviewing}
            service={service}
            onCameraImported={handleCameraImported}
          />
        </div>
      </div>
    </div>
  );
}
