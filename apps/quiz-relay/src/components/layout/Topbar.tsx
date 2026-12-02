import OfflineBadge from "./OfflineBadge";
import { BrandMark } from "./Sidebar";

export default function Topbar({ title }: { title: string }) {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--background)]/90 px-4 py-3 backdrop-blur-xl sm:px-8 lg:py-4">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <BrandMark size={20} className="h-10 w-10 lg:hidden" />
          <h1 key={title} className="swap-in truncate text-xl font-extrabold sm:text-2xl">
            {title}
          </h1>
        </div>

        <OfflineBadge />
      </div>
    </header>
  );
}
