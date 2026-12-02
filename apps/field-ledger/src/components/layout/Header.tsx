import { Moon, Sun } from "../../../../shared/icons";

import OfflineBadge from "./OfflineBadge";
import { BrandMark } from "./Sidebar";

interface HeaderProps {
  title: string;
  description: string;
  darkMode: boolean;
  toggleTheme: () => void;
}

export default function Header({
  title,
  description,
  darkMode,
  toggleTheme,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--background)]/90 px-4 py-3 backdrop-blur-xl sm:px-6 lg:px-10 lg:py-4">
      <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <BrandMark size={20} className="h-10 w-10 lg:hidden" />

          <div key={title} className="swap-in min-w-0">
            <h2 className="truncate text-xl font-extrabold text-[var(--text)] sm:text-2xl">
              {title}
            </h2>
            <p className="hidden text-sm text-[var(--muted)] sm:block">{description}</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <OfflineBadge />

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${darkMode ? "light" : "dark"} mode`}
            title={`Switch to ${darkMode ? "light" : "dark"} mode`}
            className="grid h-10 w-10 place-items-center rounded-xl text-[var(--text)] hover:bg-[var(--hover)]"
          >
            <span key={darkMode ? "sun" : "moon"} className="swap-in">
              {darkMode ? <Sun size={20} /> : <Moon size={20} />}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
