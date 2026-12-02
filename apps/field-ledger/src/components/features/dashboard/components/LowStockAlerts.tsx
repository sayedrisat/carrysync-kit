import { AlertTriangle, ArrowRight } from "../../../../../../shared/icons";
import type { useInventory } from "../../../../hooks/useInventory";

type Warning = ReturnType<typeof useInventory>["warnings"][number];

interface Props {
  warnings: Warning[];
  onViewInventory: () => void;
}

/** One line that says what needs attention and takes you there. */
export default function LowStockAlerts({ warnings, onViewInventory }: Props) {
  const named = warnings.slice(0, 2).map((warning) => `${warning.label} (${warning.balance})`).join(", ");
  const more = warnings.length - 2;

  return (
    <section>
      <button
        type="button"
        onClick={onViewInventory}
        className="group flex w-full items-center gap-4 rounded-[18px] bg-[var(--warn-soft)] p-4 text-left text-[var(--warn)]"
      >
        <AlertTriangle size={30} />
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-bold">
            {warnings.length} {warnings.length === 1 ? "product needs" : "products need"} restocking
          </span>
          <span className="mt-0.5 block truncate text-sm">
            {named}
            {more > 0 && ` and ${more} more`}
          </span>
        </span>
        <ArrowRight size={20} />
      </button>
    </section>
  );
}
