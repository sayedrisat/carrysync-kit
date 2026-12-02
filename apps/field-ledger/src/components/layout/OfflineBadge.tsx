import { CheckCircle2, CloudOff, LoaderCircle, RefreshCw } from "lucide-react";

import { useOfflineStatus } from "../../hooks/useOfflineStatus";

const base =
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--border)] px-2.5 py-1.5 text-[11px] font-semibold sm:px-3 sm:py-2 sm:text-xs";

/** Tells people when it is safe to go offline. */
export default function OfflineBadge() {
  const state = useOfflineStatus();

  // The development server has no service worker, so there is nothing to report.
  if (import.meta.env.DEV) return null;

  if (state === "unavailable") {
    return (
      <button
        type="button"
        onClick={() => void window.carrysyncOffline?.check({ repair: true })}
        title="Offline setup is incomplete. Connect to the internet and retry. Your saved data is safe."
        className={`${base} bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300`}
      >
        <RefreshCw size={14} />
        Retry offline setup
      </button>
    );
  }

  if (state === "ready" || state === "update-ready") {
    const updating = state === "update-ready";

    return (
      <span
        title={
          updating
            ? "A new version is saved. Close every FieldLedger tab and open it again to use it."
            : "FieldLedger is saved on this device and works without internet."
        }
        className={`${base} bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-300`}
      >
        {updating ? <RefreshCw size={14} /> : <CheckCircle2 size={14} />}
        {updating ? "Reopen to update" : "Offline ready"}
      </span>
    );
  }

  if (state === "unsupported") {
    return (
      <span
        title="This browser cannot save the app for offline use."
        className={`${base} text-[var(--muted)]`}
      >
        <CloudOff size={14} />
        Online only
      </span>
    );
  }

  return (
    <span className={`${base} text-[var(--muted)]`}>
      <LoaderCircle size={14} className="animate-spin" />
      Preparing offline
    </span>
  );
}
