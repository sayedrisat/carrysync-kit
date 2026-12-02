import type { ReactNode } from "react";

interface PageHeaderProps {
  description: ReactNode;
  action?: ReactNode;
}

/** The page title is in the top bar; this says what to do here. */
export default function PageHeader({ description, action }: PageHeaderProps) {
  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <p className="max-w-xl text-[15px] leading-relaxed text-[var(--muted)]">{description}</p>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
