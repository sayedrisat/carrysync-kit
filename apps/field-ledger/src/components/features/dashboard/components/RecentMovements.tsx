import type { useInventory } from "../../../../hooks/useInventory";
import EmptyState from "../../../ui/EmptyState";
import MovementRow from "../../../ui/MovementRow";

type Movement = ReturnType<typeof useInventory>["history"][number];

interface Props {
  movements: Movement[];
}

export default function RecentMovements({ movements }: Props) {
  return (
    <section className="min-w-0 rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
      <h3 className="text-lg font-bold text-[var(--text)]">Latest movements</h3>

      {movements.length === 0 ? (
        <EmptyState icon="ArrowLeftRight" title="Nothing moved yet" hint="Stock going in and out shows up here." />
      ) : (
        <ul className="mt-1.5 divide-y divide-[var(--border)]">
          {movements.slice(0, 5).map((movement) => (
            <MovementRow key={movement.eventId} movement={movement} />
          ))}
        </ul>
      )}
    </section>
  );
}
