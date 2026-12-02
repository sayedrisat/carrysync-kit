import { ArrowRight } from "../../../../../../shared/icons";

interface Impact {
  productKey: string;
  label: string;
  delta: number;
  balanceBefore: number;
  balanceAfter: number;
}

/** How each product's stock would change. */
export default function ImpactList({ impact }: { impact: Impact[] }) {
  return (
    <ul className="stagger mt-3 space-y-2">
      {impact.map((item) => (
        <li
          key={item.productKey}
          className="flex items-center justify-between gap-3 rounded-xl bg-[var(--hover)] px-4 py-3"
        >
          <span className="min-w-0">
            <span className="block truncate text-[15px] font-semibold">{item.label}</span>
            <span className={`text-sm font-semibold ${item.delta < 0 ? "text-[var(--out)]" : "text-[var(--in)]"}`}>
              {item.delta < 0 ? "−" : "+"}
              {Math.abs(item.delta)}
            </span>
          </span>

          <span aria-hidden="true" className="flex shrink-0 items-center gap-2.5 font-module text-2xl font-semibold">
            <span className="text-[var(--muted)]">{item.balanceBefore}</span>
            <ArrowRight size={15} className="text-[var(--muted)]" />
            {item.balanceAfter}
          </span>
          <span className="sr-only">
            Balance: {item.balanceBefore} → {item.balanceAfter}
          </span>
        </li>
      ))}
    </ul>
  );
}
