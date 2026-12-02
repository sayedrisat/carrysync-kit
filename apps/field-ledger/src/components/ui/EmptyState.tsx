import type { ReactNode } from "react";

import { AssembledIcon } from "../../../../shared/icons";
import type { IconName } from "../../../../shared/icon-art";

interface EmptyStateProps {
  icon: IconName;
  title: string;
  hint: string;
  action?: ReactNode;
}

export default function EmptyState({ icon, title, hint, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center px-5 py-10 text-center">
      <AssembledIcon name={icon} size={72} className="text-[var(--primary)]" />
      <p className="mt-5 font-display text-lg font-bold text-[var(--text)]">{title}</p>
      <p className="mt-1 max-w-xs text-sm text-[var(--muted)]">{hint}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
