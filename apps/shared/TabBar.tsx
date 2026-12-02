import type { CSSProperties } from "react";

import { Icon } from "./icons";
import type { IconName } from "./icon-art";

export interface Tab<Page extends string> {
  page: Page;
  /** Full name, used by the desktop sidebar and screen readers. */
  label: string;
  /** Shorter text for the phone tab bar; must be part of `label`. */
  short: string;
  icon: IconName;
}

interface TabBarProps<Page extends string> {
  /** Five tabs. The middle one is the QR action and gets the raised block. */
  tabs: readonly Tab<Page>[];
  active: Page;
  onNavigate: (page: Page) => void;
}

export function TabBar<Page extends string>({ tabs, active, onNavigate }: TabBarProps<Page>) {
  const activeIndex = tabs.findIndex((tab) => tab.page === active);

  return (
    <nav
      aria-label="Main navigation"
      className="tabbar fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border)] bg-[var(--surface)] lg:hidden"
    >
      <span className="tabbar-marker" aria-hidden="true" style={{ "--tab": activeIndex } as CSSProperties}>
        <i /><i /><i />
      </span>

      <div className="grid grid-cols-5">
        {tabs.map((tab, index) => {
          const current = index === activeIndex;
          const raised = index === 2;

          return (
            <button
              key={tab.page}
              type="button"
              onClick={() => onNavigate(tab.page)}
              aria-label={tab.label}
              aria-current={current ? "page" : undefined}
              className={`flex h-[68px] flex-col items-center justify-end gap-1.5 pb-2.5 text-[11px] font-semibold ${
                current ? "text-[var(--text)]" : "text-[var(--muted)]"
              }`}
            >
              {raised ? (
                <span className="btn-spark -mt-7 grid h-[52px] w-[52px] place-items-center rounded-2xl ring-[5px] ring-[var(--surface)]">
                  <Icon name={tab.icon} size={25} />
                </span>
              ) : (
                <Icon
                  name={tab.icon}
                  size={20}
                  style={current ? ({ "--icon-accent": "var(--spark-deep)", "--icon-accent-opacity": 1 } as CSSProperties) : {}}
                />
              )}
              {tab.short}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

/** Desktop sidebar list with a highlight that slides to the active page. */
export function SideNav<Page extends string>({ tabs, active, onNavigate }: TabBarProps<Page>) {
  const activeIndex = tabs.findIndex((tab) => tab.page === active);

  return (
    <nav aria-label="Main navigation" className="relative mt-10 flex flex-col gap-1.5">
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-12 rounded-xl bg-[var(--spark)] transition-transform duration-[360ms] ease-[var(--ease-smooth-out)]"
        style={{ transform: `translateY(${activeIndex * 54}px)` }}
      />

      {tabs.map((tab, index) => {
        const current = index === activeIndex;

        return (
          <button
            key={tab.page}
            type="button"
            onClick={() => onNavigate(tab.page)}
            aria-current={current ? "page" : undefined}
            className={`relative flex h-12 items-center gap-3.5 rounded-xl px-3.5 text-left text-[15px] font-semibold ${
              current ? "text-[var(--on-spark)]" : "text-[var(--muted)] hover:text-[var(--text)]"
            }`}
          >
            <Icon name={tab.icon} size={20} />
            {tab.label}
          </button>
        );
      })}
    </nav>
  );
}
