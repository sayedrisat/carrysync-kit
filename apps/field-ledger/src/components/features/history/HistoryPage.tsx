import { useMemo, useState } from "react";

import { Download, Search } from "../../../../../shared/icons";
import { downloadCsv, formatLocalDateTime, localDateStamp } from "../../../../../shared/download";
import { toCsv } from "@carrysync/domain";
import type { useInventory } from "../../../hooks/useInventory";
import EmptyState from "../../ui/EmptyState";
import MovementRow from "../../ui/MovementRow";
import PageBar from "../../ui/PageBar";
import { Segmented } from "../../ui/Segmented";

type Movement = ReturnType<typeof useInventory>["history"][number];
type OriginFilter = "all" | "local" | "imported";

interface Props {
  history: Movement[];
}

function dayLabel(date: Date): string {
  const today = new Date();
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" });
}

export default function HistoryPage({ history }: Props) {
  const [search, setSearch] = useState("");
  const [origin, setOrigin] = useState<OriginFilter>("all");

  // One filtered list: the screen below and the CSV export both use it, so the
  // downloaded file always matches what the user sees.
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return history.filter(
      (movement) =>
        movement.productLabel.toLowerCase().includes(query) &&
        (origin === "all" || movement.origin === origin),
    );
  }, [history, search, origin]);

  const days = useMemo(() => {
    const groups = new Map<string, Movement[]>();

    for (const movement of filtered) {
      const day = dayLabel(new Date(movement.createdAt));
      groups.set(day, [...(groups.get(day) ?? []), movement]);
    }

    return [...groups];
  }, [filtered]);

  const imported = history.filter((item) => item.origin === "imported").length;

  function downloadHistoryCsv() {
    const rows = filtered.map((movement) => [
      movement.productLabel,
      movement.delta,
      movement.balanceAfter,
      formatLocalDateTime(new Date(movement.createdAt)),
      movement.origin === "imported" ? "By QR" : "This phone",
      movement.eventId,
    ]);
    downloadCsv(
      `fieldledger-history-${localDateStamp()}.csv`,
      toCsv(["Product", "Change", "Balance after", "Date", "Source", "Record ID"], rows),
    );
  }

  return (
    <div className="stagger space-y-6">
      <PageBar
        figure={history.length}
        unit={history.length === 1 ? "record" : "records"}
        detail={`${imported.toLocaleString()} came from another phone by QR code.`}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative w-full sm:max-w-sm">
          <span className="sr-only">Search history by product</span>
          <Search size={20} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search products"
            className="field pl-11"
          />
        </label>

        <Segmented
          label="Where records came from"
          value={origin}
          onChange={setOrigin}
          options={[
            { value: "all", label: "All" },
            { value: "local", label: "This phone" },
            { value: "imported", label: "By QR" },
          ]}
        />

        {filtered.length > 0 && (
          <button
            type="button"
            onClick={downloadHistoryCsv}
            className="btn-quiet inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold sm:w-auto"
          >
            <Download size={18} />
            Download CSV
          </button>
        )}
      </div>

      {days.length === 0 ? (
        <EmptyState
          icon="History"
          title={history.length === 0 ? "No records yet" : "No match"}
          hint={history.length === 0 ? "Every stock change is kept here." : "Try another product name or filter."}
        />
      ) : (
        <div key={origin} className="stagger space-y-6">
          {days.map(([day, movements]) => (
            <section key={day}>
              <h3 className="mb-2 px-1 text-base font-bold text-[var(--text)]">{day}</h3>
              <ul className="divide-y divide-[var(--border)] rounded-[22px] border border-[var(--border)] bg-[var(--surface)] px-4 sm:px-5">
                {movements.map((movement) => (
                  <MovementRow key={movement.eventId} movement={movement} timeOnly />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
