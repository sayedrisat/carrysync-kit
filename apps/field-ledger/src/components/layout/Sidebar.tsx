import { Icon } from "../../../../shared/icons";
import { SideNav, TabBar, type Tab } from "../../../../shared/TabBar";

export type AppPage =
  | "dashboard"
  | "inventory"
  | "movements"
  | "history"
  | "sync";

const tabs: readonly Tab<AppPage>[] = [
  { page: "dashboard", label: "Overview", short: "Overview", icon: "LayoutDashboard" },
  { page: "inventory", label: "Inventory", short: "Inventory", icon: "Package" },
  { page: "sync", label: "QR Sync", short: "QR Sync", icon: "QrCode" },
  { page: "movements", label: "Movements", short: "Movements", icon: "ArrowLeftRight" },
  { page: "history", label: "History", short: "History", icon: "History" },
];

interface SidebarProps {
  activePage: AppPage;
  onNavigate: (page: AppPage) => void;
}

/** Sidebar on large screens, tab bar on phones. */
export default function Sidebar({ activePage, onNavigate }: SidebarProps) {
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[250px] flex-col border-r border-[var(--border)] bg-[var(--surface)] px-5 py-7 lg:flex">
        <div className="flex items-center gap-3 px-1">
          <BrandMark size={25} className="h-12 w-12" />
          <div>
            <h1 className="text-xl font-extrabold text-[var(--text)]">FieldLedger</h1>
            <p className="text-xs text-[var(--muted)]">by CarrySync</p>
          </div>
        </div>

        <SideNav tabs={tabs} active={activePage} onNavigate={onNavigate} />

        <p className="mt-auto px-1 text-xs leading-relaxed text-[var(--muted)]">
          Everything is saved on this device. Share it with a QR code.
        </p>
      </aside>

      <TabBar tabs={tabs} active={activePage} onNavigate={onNavigate} />
    </>
  );
}

export function BrandMark({ size, className = "" }: { size: number; className?: string }) {
  return (
    <span className={`night grid shrink-0 place-items-center rounded-xl ${className}`}>
      <Icon name="ledgerMark" size={size} />
    </span>
  );
}
