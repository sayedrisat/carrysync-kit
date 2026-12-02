import { Icon } from "../../../../shared/icons";
import { SideNav, TabBar, type Tab } from "../../../../shared/TabBar";

export type Page = "dashboard" | "create" | "import" | "student" | "results";

const tabs: readonly Tab<Page>[] = [
  { page: "dashboard", label: "Dashboard", short: "Dashboard", icon: "LayoutDashboard" },
  { page: "create", label: "Create a quiz", short: "Create", icon: "PlusCircle" },
  { page: "import", label: "Scan & import", short: "Scan", icon: "ScanLine" },
  { page: "student", label: "My quizzes", short: "My quizzes", icon: "PencilLine" },
  { page: "results", label: "Results", short: "Results", icon: "BarChart3" },
];

interface SidebarProps {
  activePage: Page;
  onNavigate: (page: Page) => void;
}

/** Sidebar on large screens, tab bar on phones. */
export default function Sidebar({ activePage, onNavigate }: SidebarProps) {
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-[var(--border)] bg-[var(--surface)] px-5 py-7 lg:flex">
        <div className="flex items-center gap-3 px-1">
          <BrandMark size={25} className="h-12 w-12" />
          <div>
            <h1 className="text-xl font-extrabold text-[var(--text)]">QuizRelay</h1>
            <p className="text-xs text-[var(--muted)]">by CarrySync</p>
          </div>
        </div>

        <SideNav tabs={tabs} active={activePage} onNavigate={onNavigate} />

        <p className="mt-auto px-1 text-xs leading-relaxed text-[var(--muted)]">
          Quizzes and answers stay on this device. Share them with a QR code.
        </p>
      </aside>

      <TabBar tabs={tabs} active={activePage} onNavigate={onNavigate} />
    </>
  );
}

export function BrandMark({ size, className = "" }: { size: number; className?: string }) {
  return (
    <span className={`night grid shrink-0 place-items-center rounded-xl ${className}`}>
      <Icon name="quizMark" size={size} />
    </span>
  );
}
