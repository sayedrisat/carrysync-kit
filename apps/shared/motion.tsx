import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { AssembledIcon } from "./icons";
import type { IconName } from "./icon-art";

const at = (index: number) => ({ "--i": index }) as CSSProperties;

/** Changed digits drop into place; digits that stay the same do not move. */
export function RollingNumber({ value }: { value: number }) {
  const text = value.toLocaleString("en-US");

  // Counted from the right, so 9 → 10 keeps the ones place stable.
  return (
    <span className="digits">
      {[...text].map((character, index) => (
        <span key={`${text.length - index}-${character}`} style={at(index)}>
          {character}
        </span>
      ))}
    </span>
  );
}

interface ModuleMeterProps {
  value: number;
  max: number;
  blocks?: number;
  className?: string;
}

/** An amount as a row of blocks. Any amount above zero lights at least one. */
export function ModuleMeter({ value, max, blocks = 12, className = "" }: ModuleMeterProps) {
  const filled = value <= 0 || max <= 0 ? 0 : Math.max(1, Math.round((Math.min(value, max) / max) * blocks));

  return (
    <span className={`meter ${className}`} aria-hidden="true">
      {Array.from({ length: blocks }, (_, index) => (
        <i key={index} className={index < filled ? "on" : undefined} style={at(index)} />
      ))}
    </span>
  );
}

/** Twinkling modules in the corner of a night panel. */
export function NightModules() {
  return (
    <span className="night-modules" aria-hidden="true">
      {Array.from({ length: 63 }, (_, index) => {
        const noise = (index * 47 + (index % 7) * 13) % 29;
        return (
          <i
            key={index}
            className={noise % 3 === 0 ? "off" : undefined}
            style={{ animationDelay: `${noise * -170}ms` }}
          />
        );
      })}
    </span>
  );
}

export function Loader({ label }: { label: string }) {
  return (
    <span className="flex flex-col items-center gap-4 text-sm font-medium text-[var(--muted)]">
      <span className="loader" aria-hidden="true">
        {Array.from({ length: 9 }, (_, index) => (
          <i key={index} style={at((index % 3) + Math.floor(index / 3))} />
        ))}
      </span>
      {label}
    </span>
  );
}

const COVER = 14;

/** A scattered but repeatable order, so the reveal never runs along rows. */
function scatter(index: number): number {
  let hash = Math.imul(index + 1, 0x9e3779b1);
  hash = Math.imul(hash ^ (hash >>> 15), 0x85ebca6b);
  return ((hash ^ (hash >>> 13)) >>> 0) % 100;
}

/** A QR image that assembles module by module. The code underneath is always complete. */
export function QrReveal({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  return (
    <span key={src} className={`qr-reveal block ${className}`}>
      <img src={src} alt={alt} className="block aspect-square w-full object-contain" />
      <span className="qr-reveal-cover" aria-hidden="true">
        {Array.from({ length: COVER * COVER }, (_, index) => (
          <i key={index} style={{ animationDelay: `${scatter(index) * 7}ms` }} />
        ))}
      </span>
    </span>
  );
}

export function Viewfinder({ active, children }: { active: boolean; children: ReactNode }) {
  return (
    <div className={`viewfinder ${active ? "" : "hidden"}`}>
      {children}
      <span className="viewfinder-frame" aria-hidden="true">
        <i /><i /><i /><i /><b />
      </span>
    </div>
  );
}

const CLOSE_MS = 160;

interface SheetProps {
  labelledBy: string;
  onClose: () => void;
  className?: string;
  /** Receives `close`, which plays the exit animation before calling `onClose`. */
  children: (close: () => void) => ReactNode;
}

/** A bottom sheet on phones and a centred dialog on larger screens. Mount it to open it. */
export function Sheet({ labelledBy, onClose, className = "", children }: SheetProps) {
  const [closing, setClosing] = useState(false);
  const panelRef = useRef<HTMLElement>(null);

  const close = useCallback(() => setClosing(true), []);

  useEffect(() => {
    if (!closing) return;
    const timer = setTimeout(onClose, CLOSE_MS);
    return () => clearTimeout(timer);
  }, [closing, onClose]);

  useEffect(() => {
    const opener = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus({ preventScroll: true });

    return () => {
      document.body.style.overflow = overflow;
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        close();
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;

      // Keep keyboard focus inside the sheet while it is open.
      const focusable = [...panelRef.current.querySelectorAll<HTMLElement>(
        "button:not(:disabled), input, select, textarea, summary, a[href]",
      )].filter((element) => element.offsetParent !== null);
      const first = focusable[0];
      const last = focusable.at(-1);
      const current = document.activeElement;

      if (event.shiftKey && (current === first || current === panelRef.current)) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && current === last) {
        event.preventDefault();
        first?.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [close]);

  // Inside .app-shell, so the sheet keeps the app's theme colours.
  return createPortal(
    <div
      className={`sheet-backdrop fixed inset-0 z-[100] flex items-end justify-center bg-black/55 sm:items-center sm:p-4 ${closing ? "sheet-closing" : ""}`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <section
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className={`sheet-panel max-h-[92dvh] w-full overflow-y-auto rounded-t-[28px] bg-[var(--surface)] p-5 pb-8 text-[var(--text)] shadow-2xl outline-none sm:rounded-[28px] sm:p-7 ${className}`}
      >
        <span aria-hidden="true" className="mx-auto mb-4 block h-1.5 w-12 rounded-sm bg-[var(--border)] sm:hidden" />
        {children(close)}
      </section>
    </div>,
    document.querySelector(".app-shell") ?? document.body,
  );
}

export interface ToastMessage {
  id: number;
  icon: IconName;
  title: string;
  detail?: string;
}

/** Confirms something that just happened, then leaves on its own. Give it `key={toast.id}`. */
export function Toast({ toast, onDone }: { toast: ToastMessage; onDone: () => void }) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const leave = setTimeout(() => setLeaving(true), 2800);
    const done = setTimeout(onDone, 3050);
    return () => {
      clearTimeout(leave);
      clearTimeout(done);
    };
  }, [onDone]);

  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-28 z-[90] flex justify-center lg:bottom-8">
      <div
        aria-live="polite"
        className={`toast night flex max-w-md items-center gap-3.5 rounded-2xl px-4 py-3.5 shadow-xl ${leaving ? "toast-leaving" : ""}`}
      >
        <AssembledIcon name={toast.icon} size={34} className="shrink-0 text-[var(--on-night)]" />
        <span className="min-w-0">
          <span className="block truncate text-sm font-bold">{toast.title}</span>
          {toast.detail && <span className="mt-0.5 block text-xs opacity-75">{toast.detail}</span>}
        </span>
      </div>
    </div>
  );
}
