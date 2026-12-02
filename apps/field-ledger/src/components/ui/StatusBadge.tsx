import type { useInventory } from "../../hooks/useInventory";

type Status = ReturnType<typeof useInventory>["products"][number]["status"];

const look: Record<Status, { label: string; className: string }> = {
  ok: { label: "In stock", className: "bg-[var(--in-soft)] text-[var(--in)]" },
  low: { label: "Low stock", className: "bg-[var(--warn-soft)] text-[var(--warn)]" },
  out: { label: "Out of stock", className: "bg-[var(--out-soft)] text-[var(--out)]" },
  negative: { label: "Below zero", className: "bg-[var(--out-soft)] text-[var(--out)]" },
};

export default function StatusBadge({ status }: { status: Status }) {
  return (
    <span className={`inline-flex whitespace-nowrap rounded-md px-2 py-1 text-xs font-semibold ${look[status].className}`}>
      {look[status].label}
    </span>
  );
}
