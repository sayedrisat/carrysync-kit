import type { ReactNode } from "react";

import { RollingNumber } from "../../../../shared/motion";

interface PageBarProps {
  figure: number;
  unit: string;
  detail: ReactNode;
  action?: ReactNode;
}

/** Opens a page with its most useful number instead of a description of the page. */
export default function PageBar({ figure, unit, detail, action }: PageBarProps) {
  return (
    <section className="flex flex-wrap items-end justify-between gap-x-6 gap-y-5">
      <div>
        <p className="flex items-baseline gap-2.5 text-[var(--text)]">
          <span className="font-module text-6xl font-semibold leading-none">
            <RollingNumber value={figure} />
          </span>
          <span className="text-lg font-semibold">{unit}</span>
        </p>
        <p className="mt-2 text-sm text-[var(--muted)]">{detail}</p>
      </div>

      {action && <div className="w-full sm:w-auto">{action}</div>}
    </section>
  );
}
