import type { useInventory } from "../../../../hooks/useInventory";
import ImpactList from "./ImpactList";

type Service = NonNullable<ReturnType<typeof useInventory>["service"]>;

interface ImportReviewProps {
  preview: Awaited<ReturnType<Service["previewImport"]>>;
  onConfirm: () => void;
  onCancel: () => void;
  importing: boolean;
}

export default function ImportReview({
  preview,
  onConfirm,
  onCancel,
  importing,
}: ImportReviewProps) {
  const counts = [
    { label: "New movements", value: preview.newEvents.length },
    { label: "Duplicates", value: preview.duplicateEvents.length },
    { label: "Conflicts", value: preview.conflicts.length },
  ];

  return (
    <section className="swap-in rounded-[22px] border-[1.5px] border-[var(--primary)] bg-[var(--surface)] p-5 sm:p-6">
      <h3 className="text-lg font-bold">Import review</h3>

      <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
        {counts.map((count) => (
          <div key={count.label} className="rounded-xl bg-[var(--hover)] p-3 sm:p-4">
            <p className="font-module text-3xl font-semibold leading-none">{count.value}</p>
            <p className="mt-2 text-[13px] text-[var(--muted)]">{count.label}</p>
          </div>
        ))}
      </div>

      {preview.impact.length > 0 && <ImpactList impact={preview.impact} />}

      {preview.conflicts.length > 0 && (
        <p className="mt-4 text-sm font-medium text-[var(--out)]">
          A record here conflicts with one already saved, so nothing can be imported.
        </p>
      )}

      <div className="mt-5 flex gap-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={importing}
          className="btn-quiet flex-1 rounded-xl px-5 py-3 text-[15px] font-bold sm:flex-none"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={!preview.canImport || importing}
          className="btn-primary flex-[1.6] rounded-xl px-5 py-3 text-[15px] font-bold sm:flex-none"
        >
          {importing ? "Saving..." : "Confirm import"}
        </button>
      </div>
    </section>
  );
}
