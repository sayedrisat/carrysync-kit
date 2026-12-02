import { useEffect, useRef, useState } from "react";
import {
  CameraScanner,
  type CameraState,
  type TransferState,
} from "@carrysync/camera";
import decoderWasmUrl from "@carrysync/camera/decoder.wasm?url";
import cameraNoticesUrl from "@carrysync/camera/notices?url";
import { CarrySyncError, serializeEvents } from "@carrysync/core";
import type { QuizImportPreview } from "@carrysync/domain/quiz-relay";

import { AssembledIcon, ScanLine } from "../../../../shared/icons";
import { Viewfinder } from "../../../../shared/motion";
import { errorText } from "../../lib/errors";
import type { QuizRelayService } from "../../services/carrysync";
import ImportPreview from "./ImportPreview";

interface CameraImportProps {
  service: QuizRelayService;
  onImported: (preview: QuizImportPreview) => void;
}

function cameraText(camera: CameraState): string {
  switch (camera.state) {
    case "error":
      return camera.message;
    case "requesting":
      return "Waiting for camera permission...";
    case "scanning":
      return "Point the camera at a QuizRelay QR code.";
    default:
      return "Scan a quiz from your teacher, or answers from a student.";
  }
}

function transferText(transfer: TransferState): string {
  switch (transfer.state) {
    case "review":
      return "QR code found. Review it below.";
    case "importing":
      return "Importing...";
    case "imported":
      return `${transfer.result.added} record(s) imported.`;
    case "duplicate":
      return "Already imported. Nothing was changed.";
    case "error":
      return errorText(new CarrySyncError(transfer.code, transfer.message));
    default:
      return "";
  }
}

export default function CameraImport({ service, onImported }: CameraImportProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const scannerRef = useRef<CameraScanner | null>(null);
  const [camera, setCamera] = useState<CameraState>({ state: "idle" });
  const [transfer, setTransfer] = useState<TransferState>({ state: "idle" });
  const [preview, setPreview] = useState<QuizImportPreview | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  useEffect(() => {
    let latest = 0;
    const scanner = new CameraScanner({
      app: service.app,
      importer: service,
      wasmUrl: decoderWasmUrl,
    });
    scannerRef.current = scanner;

    const offCamera = scanner.subscribe(setCamera);
    const offImports = scanner.imports.subscribe((next) => {
      const request = ++latest;
      setTransfer(next);
      if (next.state === "importing") return;

      setPreview(null);
      setPreviewError(null);
      if (next.state !== "review") return;

      service.previewImport(serializeEvents(service.app, next.envelope.events)).then(
        (result) => {
          if (request === latest) setPreview(result);
        },
        (cause: unknown) => {
          if (request === latest) setPreviewError(errorText(cause));
        },
      );
    });

    return () => {
      latest = -1;
      offCamera();
      offImports();
      scanner.dispose();
      if (scannerRef.current === scanner) scannerRef.current = null;
    };
  }, [service]);

  async function confirmImport() {
    const reviewed = preview;
    const result = await scannerRef.current?.imports.confirmImport();
    if (reviewed && result?.state === "imported") onImported(reviewed);
  }

  const active = camera.state === "requesting" || camera.state === "scanning";
  const importing = transfer.state === "importing";
  const reviewing = transfer.state === "review" || importing;
  const message = previewError ?? (transferText(transfer) || cameraText(camera));

  return (
    <section className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
      <Viewfinder active={active}>
        <video
          ref={videoRef}
          muted
          playsInline
          aria-label="Camera preview"
          className="aspect-square w-full object-cover sm:aspect-[4/3]"
        />
      </Viewfinder>

      {!active && !reviewing && (
        <div className="grid place-items-center rounded-[18px] bg-[var(--hover)] py-9">
          <AssembledIcon
            key={transfer.state}
            name={transfer.state === "imported" ? "Check" : "ScanLine"}
            size={84}
            className="text-[var(--primary)]"
          />
        </div>
      )}

      <div className="mt-4">
        {active ? (
          <button
            type="button"
            onClick={() => scannerRef.current?.stop()}
            className="btn-quiet w-full rounded-xl px-5 py-3.5 text-[15px] font-bold"
          >
            Stop camera
          </button>
        ) : (
          <button
            type="button"
            disabled={reviewing}
            onClick={() => {
              if (videoRef.current) void scannerRef.current?.start(videoRef.current);
            }}
            className="btn-spark inline-flex w-full items-center justify-center gap-2.5 rounded-xl px-5 py-3.5 text-[15px] font-bold"
          >
            <ScanLine size={20} />
            {transfer.state === "imported" || transfer.state === "duplicate"
              ? "Scan another code"
              : "Start camera"}
          </button>
        )}
      </div>

      <p
        role="status"
        aria-live="polite"
        className="mt-4 text-center text-[15px] font-medium text-[var(--muted)]"
      >
        {message}
      </p>

      {reviewing && (preview || previewError) && (
        <ReviewActions
          preview={preview}
          importing={importing}
          onConfirm={() => void confirmImport()}
          onCancel={() => scannerRef.current?.imports.clear()}
        />
      )}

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

interface ReviewActionsProps {
  preview: QuizImportPreview | null;
  importing: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

function ReviewActions({ preview, importing, onConfirm, onCancel }: ReviewActionsProps) {
  const cancel = (
    <button
      type="button"
      disabled={importing}
      onClick={onCancel}
      className="btn-quiet rounded-xl px-5 py-3 text-[15px] font-bold"
    >
      Cancel
    </button>
  );

  if (!preview) return <div className="mt-4">{cancel}</div>;

  return (
    <ImportPreview preview={preview}>
      <button
        type="button"
        disabled={importing || !preview.canImport}
        onClick={onConfirm}
        className="btn-primary flex-1 rounded-xl px-5 py-3 text-[15px] font-bold"
      >
        {importing ? "Importing..." : "Confirm import"}
      </button>
      {cancel}
    </ImportPreview>
  );
}
