import { useEffect, useRef, useState } from "react";
import {
  CameraScanner,
  type CameraState,
  type TransferState,
} from "@carrysync/camera";
import decoderWasmUrl from "@carrysync/camera/decoder.wasm?url";
import cameraNoticesUrl from "@carrysync/camera/notices?url";
import { CarrySyncError, serializeEvents } from "@carrysync/core";
import { describeError } from "@carrysync/domain";

import { AssembledIcon, ScanLine } from "../../../../../../shared/icons";
import { Viewfinder } from "../../../../../../shared/motion";
import ImpactList from "./ImpactList";

import { useInventory } from "../../../../hooks/useInventory";

type FieldLedgerService = NonNullable<
  ReturnType<typeof useInventory>["service"]
>;

type Preview = Awaited<ReturnType<FieldLedgerService["previewImport"]>>;

interface QrScannerProps {
  value: string;
  onChange: (value: string) => void;
  onReview: () => void;
  reviewing: boolean;
  service: FieldLedgerService;
  onCameraImported: (result: TransferState) => void;
}

export default function QrScanner({
  value,
  onChange,
  onReview,
  reviewing,
  service,
  onCameraImported,
}: QrScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const scannerRef = useRef<CameraScanner | null>(null);

  const [camera, setCamera] = useState<CameraState>({
    state: "idle",
  });

  const [transfer, setTransfer] = useState<TransferState>({
    state: "idle",
  });

  // Desktops rarely have a camera pointed at a phone, so the text box starts open there.
  const [pasteOpen] = useState(() => window.matchMedia("(min-width: 1024px)").matches);

  // What the scanned code would change, shown before anything is saved.
  const [preview, setPreview] = useState<Preview | null>(null);

  useEffect(() => {
    let latest = 0;

    const scanner = new CameraScanner({
      app: service.app,
      importer: service,
      wasmUrl: decoderWasmUrl,
    });

    scannerRef.current = scanner;

    const unsubscribeCamera = scanner.subscribe(setCamera);
    const unsubscribeImport = scanner.imports.subscribe((next) => {
      const request = ++latest;
      setTransfer(next);
      if (next.state === "importing") return;

      setPreview(null);
      if (next.state !== "review") return;

      service.previewImport(serializeEvents(service.app, next.envelope.events)).then(
        (result) => {
          if (request === latest) setPreview(result);
        },
        () => {
          // The confirm step checks everything again and reports the problem.
        },
      );
    });

    return () => {
      latest = -1;
      unsubscribeCamera();
      unsubscribeImport();
      scanner.dispose();

      if (scannerRef.current === scanner) {
        scannerRef.current = null;
      }
    };
  }, [service]);

  const startCamera = () => {
    if (videoRef.current) {
      void scannerRef.current?.start(videoRef.current);
    }
  };

  const stopCamera = () => {
    scannerRef.current?.stop();
  };

  const confirmCameraImport = async () => {
    const result = await scannerRef.current?.imports.confirmImport();

    if (result?.state === "imported" || result?.state === "duplicate") {
      onCameraImported(result);
    }
  };

  const cancelCameraImport = () => {
    scannerRef.current?.imports.clear();
  };

  const cameraBusy =
    camera.state === "requesting" ||
    camera.state === "scanning";

  const importing = transfer.state === "importing";
  const cameraReview = transfer.state === "review" || importing;

  return (
    <section className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
      <h3 className="text-lg font-bold">Scan the other phone</h3>

      <div className="mt-4">
        <Viewfinder active={cameraBusy}>
          <video
            ref={videoRef}
            muted
            playsInline
            aria-label="Camera preview"
            className="aspect-square w-full object-cover sm:aspect-[4/3]"
          />
        </Viewfinder>
      </div>

      {!cameraBusy && !cameraReview && (
        <div className="flex flex-col items-center rounded-[18px] bg-[var(--hover)] px-5 py-8">
          <AssembledIcon
            key={transfer.state}
            name={transfer.state === "imported" ? "Check" : "ScanLine"}
            size={76}
            className="text-[var(--primary)]"
          />
        </div>
      )}

      {cameraReview && (
        <div className="swap-in rounded-[18px] border-[1.5px] border-[var(--primary)] p-4">
          <h4 className="font-display text-base font-bold">
            {preview && preview.newEvents.length === 0 ? "Already on this phone" : "Save these changes?"}
          </h4>

          {preview && preview.impact.length > 0 && <ImpactList impact={preview.impact} />}

          {preview && !preview.canImport && (
            <p className="mt-2 text-sm font-medium text-[var(--out)]">
              A record here conflicts with one already saved, so it cannot be imported.
            </p>
          )}

          <div className="mt-4 flex gap-3">
            <button
              type="button"
              onClick={cancelCameraImport}
              disabled={importing}
              className="btn-quiet flex-1 rounded-xl px-4 py-3 text-[15px] font-bold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void confirmCameraImport()}
              disabled={importing || preview?.canImport === false}
              className="btn-primary flex-[1.6] rounded-xl px-4 py-3 text-[15px] font-bold"
            >
              {importing ? "Saving..." : "Confirm import"}
            </button>
          </div>
        </div>
      )}

      {cameraBusy ? (
        <button
          type="button"
          onClick={stopCamera}
          className="btn-quiet mt-4 w-full rounded-xl px-5 py-3.5 text-[15px] font-bold"
        >
          Stop camera
        </button>
      ) : (
        !cameraReview && (
          <button
            type="button"
            onClick={startCamera}
            className="btn-spark mt-4 inline-flex w-full items-center justify-center gap-2.5 rounded-xl px-5 py-3.5 text-[15px] font-bold"
          >
            <ScanLine size={20} />
            Start camera
          </button>
        )
      )}

      <p role="status" aria-live="polite" className="mt-3 min-h-5 text-center text-sm text-[var(--muted)]">
        {transfer.state === "error"
          ? describeError(new CarrySyncError(transfer.code, transfer.message)).message
          : transfer.state === "imported"
            ? `${transfer.result.added} movement(s) imported successfully.`
            : transfer.state === "duplicate"
              ? "These movements have already been imported."
              : camera.state === "error"
                ? camera.message
                : camera.state === "scanning"
                  ? "Point the camera at the QR code."
                  : camera.state === "requesting"
                    ? "Allow the camera to continue."
                    : ""}
      </p>

      <details className="mt-3 border-t border-[var(--border)] pt-4" open={pasteOpen}>
        <summary className="cursor-pointer text-sm font-semibold text-[var(--muted)]">
          No camera? Paste the code as text
        </summary>

        <textarea
          id="scanner-text"
          aria-label="Scanner text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          rows={4}
          placeholder="Text from the other phone"
          className="field mt-3 resize-y font-mono text-xs"
        />

        <button
          type="button"
          onClick={onReview}
          disabled={!value.trim() || reviewing}
          className="btn-primary mt-3 rounded-xl px-5 py-3 text-sm font-bold"
        >
          {reviewing ? "Reviewing..." : "Review"}
        </button>
      </details>

      <a
        href={cameraNoticesUrl}
        target="_blank"
        rel="noreferrer"
        className="mt-4 inline-block text-xs text-[var(--muted)] underline"
      >
        Camera decoder notices
      </a>
    </section>
  );
}
