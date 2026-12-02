import { ArrowDownLeft, ArrowUpRight } from "../../../../shared/icons";
import type { useInventory } from "../../hooks/useInventory";

type Movement = ReturnType<typeof useInventory>["history"][number];

interface MovementRowProps {
  movement: Movement;
  /** Show only the time when the rows are already grouped by day. */
  timeOnly?: boolean;
}

export default function MovementRow({ movement, timeOnly = false }: MovementRowProps) {
  const incoming = movement.direction === "in";
  const date = new Date(movement.createdAt);
  const time = date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

  return (
    <li className="flex items-center gap-3.5 py-3.5">
      <span
        className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${
          incoming ? "bg-[var(--in-soft)] text-[var(--in)]" : "bg-[var(--out-soft)] text-[var(--out)]"
        }`}
      >
        {incoming ? <ArrowDownLeft size={20} /> : <ArrowUpRight size={20} />}
      </span>

      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold text-[var(--text)]">
          {movement.productLabel}
        </span>
        <span className="mt-0.5 block truncate text-[13px] text-[var(--muted)]">
          {timeOnly ? time : `${date.toLocaleDateString([], { day: "numeric", month: "short" })}, ${time}`}
          {movement.origin === "imported" && " · by QR"}
        </span>
      </span>

      <span className="shrink-0 text-right">
        <strong className={`block font-display text-lg font-bold tabular-nums ${incoming ? "text-[var(--in)]" : "text-[var(--out)]"}`}>
          {incoming ? "+" : "−"}
          {movement.quantity.toLocaleString()}
        </strong>
        <span className="block text-[13px] tabular-nums text-[var(--muted)]">
          {movement.balanceAfter.toLocaleString()} left
        </span>
      </span>
    </li>
  );
}
