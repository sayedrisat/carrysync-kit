import { useMemo, useState } from "react";

import { Plus, Search } from "../../../../../shared/icons";
import type { useInventory } from "../../../hooks/useInventory";
import EmptyState from "../../ui/EmptyState";
import MovementRow from "../../ui/MovementRow";
import PageBar from "../../ui/PageBar";
import { Segmented } from "../../ui/Segmented";

type Movement = ReturnType<typeof useInventory>["history"][number];

interface Props {
  history: Movement[];
  onRecord: () => void;
}

export default function MovementsPage({ history, onRecord }: Props) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "in" | "out">("all");

  const filteredMovements = useMemo(() => {
    const query = search.trim().toLowerCase();

    return history.filter(
      (movement) =>
        movement.productLabel.toLowerCase().includes(query) &&
        (filter === "all" || movement.direction === filter)
    );
  }, [history, search, filter]);

  const units = (direction: "in" | "out") =>
    history
      .filter((movement) => movement.direction === direction)
      .reduce((sum, movement) => sum + movement.quantity, 0)
      .toLocaleString();

  return (
    <div className="stagger space-y-6">
      <PageBar
        figure={history.length}
        unit={history.length === 1 ? "movement" : "movements"}
        detail={
          <>
            <strong className="font-semibold text-[var(--in)]">{units("in")} units in</strong>,{" "}
            <strong className="font-semibold text-[var(--out)]">{units("out")} units out</strong>
          </>
        }
        action={
          <button
            type="button"
            onClick={onRecord}
            className="btn-primary inline-flex w-full items-center justify-center gap-2.5 rounded-xl px-6 py-3.5 text-[15px] font-bold"
          >
            <Plus size={20} />
            Record movement
          </button>
        }
      />

      <section className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="relative w-full sm:max-w-sm">
            <span className="sr-only">Search movements by product</span>
            <Search size={20} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search products"
              className="field pl-11"
            />
          </label>

          <Segmented
            label="Show movements"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: "All" },
              { value: "in", label: "In" },
              { value: "out", label: "Out" },
            ]}
          />
        </div>

        {filteredMovements.length === 0 ? (
          <EmptyState
            icon="ArrowLeftRight"
            title={history.length === 0 ? "Nothing moved yet" : "No match"}
            hint={history.length === 0 ? "Record the first stock going in or out." : "Try another product name or filter."}
          />
        ) : (
          <ul key={filter} className="stagger mt-2 divide-y divide-[var(--border)]">
            {filteredMovements.map((movement) => (
              <MovementRow key={movement.eventId} movement={movement} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
