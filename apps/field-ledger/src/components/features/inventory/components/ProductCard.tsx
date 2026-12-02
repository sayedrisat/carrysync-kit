import { ArrowUpDown } from "../../../../../../shared/icons";
import { ModuleMeter } from "../../../../../../shared/motion";
import type { useInventory } from "../../../../hooks/useInventory";
import StatusBadge from "../../../ui/StatusBadge";
import { meterColors } from "../../../ui/meter";

type Product = ReturnType<typeof useInventory>["products"][number];

interface Props {
  product: Product;
  /** The highest balance on the page, so the meters can be compared. */
  most: number;
  onRecord: (product: Product) => void;
}

export default function ProductCard({ product, most, onRecord }: Props) {
  return (
    <li className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-5">
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 break-words text-lg font-bold text-[var(--text)]">{product.label}</h3>
        {product.status !== "ok" && <StatusBadge status={product.status} />}
      </div>

      <div className="mt-4 flex items-end justify-between gap-4">
        <p className="font-module text-5xl font-semibold leading-none text-[var(--text)]">
          {product.balance.toLocaleString()}
        </p>
        <p className="text-right text-sm leading-relaxed text-[var(--muted)]">
          <span className="font-semibold text-[var(--in)]">+{product.totalIn.toLocaleString()}</span> in
          <br />
          <span className="font-semibold text-[var(--out)]">−{product.totalOut.toLocaleString()}</span> out
        </p>
      </div>

      <ModuleMeter value={product.balance} max={most} blocks={16} className={`mt-4 ${meterColors[product.status]}`} />

      <button
        type="button"
        onClick={() => onRecord(product)}
        className="btn-quiet mt-5 flex w-full items-center justify-center gap-2.5 rounded-xl py-3 text-sm font-bold"
      >
        <ArrowUpDown size={15} />
        Record movement
      </button>
    </li>
  );
}
