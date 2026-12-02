import { QrReveal } from "../../../../../../shared/motion";

interface QrDisplayProps {
  qr: {
    svg: string;
    payload: string;
    index: number;
    total: number;
    eventCount: number;
  };
}

export default function QrDisplay({ qr }: QrDisplayProps) {
  return (
    <>
      <h3 className="text-center text-lg font-bold">
        Let the other phone scan this
      </h3>
      <p className="mt-1 text-center text-sm text-[var(--muted)]">
        {qr.eventCount} {qr.eventCount === 1 ? "record" : "records"} inside
        {qr.total > 1 && `, code ${qr.index + 1} of ${qr.total}`}
      </p>

      <div className="mx-auto mt-4 max-w-[26rem] rounded-2xl bg-white p-2">
        <QrReveal
          src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(qr.svg)}`}
          alt="CarrySync transfer QR"
        />
      </div>

      <details className="mt-4">
        <summary className="cursor-pointer text-center text-sm font-semibold text-[var(--muted)]">
          Camera not working? Send it as text
        </summary>
        <textarea
          aria-label="QR payload"
          readOnly
          value={qr.payload}
          rows={4}
          onFocus={(event) => event.target.select()}
          className="field mt-3 resize-y font-mono text-xs"
        />
      </details>
    </>
  );
}
