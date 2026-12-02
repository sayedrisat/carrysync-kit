import { ArrowRight } from "../../../../../../shared/icons";
import { ModuleMeter } from "../../../../../../shared/motion";
import type { useInventory } from "../../../../hooks/useInventory";
import EmptyState from "../../../ui/EmptyState";
import { meterColors } from "../../../ui/meter";

type Product = ReturnType<typeof useInventory>["products"][number];

interface Props {
  products: Product[];
  onViewAll: () => void;
}

export default function InventorySummary({ products, onViewAll }: Props) {
  const most = Math.max(0, ...products.map((product) => product.balance));
  const shown = [...products].sort((a, b) => b.balance - a.balance).slice(0, 5);

  return (
    <section className="min-w-0 rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-bold text-[var(--text)]">Stock levels</h3>

        {products.length > 0 && (
          <button
            type="button"
            onClick={onViewAll}
            className="group -mr-2 inline-flex shrink-0 items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-semibold text-[var(--primary)] hover:bg-[var(--hover)]"
          >
            View all <ArrowRight size={15} />
          </button>
        )}
      </div>

      {products.length === 0 ? (
        <EmptyState icon="Boxes" title="No products yet" hint="Add stock, or scan another phone's QR code." />
      ) : (
        <ul className="mt-5 space-y-5">
          {shown.map((product) => (
            <li key={product.productKey}>
              <span className="mb-2 flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate text-[15px] font-semibold text-[var(--text)]">
                  {product.label}
                </span>
                <span className="shrink-0 font-display text-lg font-bold tabular-nums text-[var(--text)]">
                  {product.balance.toLocaleString()}
                </span>
              </span>
              <ModuleMeter value={product.balance} max={most} blocks={20} className={meterColors[product.status]} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
