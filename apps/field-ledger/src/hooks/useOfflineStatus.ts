import { useSyncExternalStore } from "react";

export type OfflineState =
  | "checking"
  | "ready"
  | "update-ready"
  | "unavailable"
  | "unsupported";

declare global {
  interface Window {
    /** Added to production builds by scripts/build-app-pwa.mjs; absent on the dev server. */
    carrysyncOffline?: {
      readonly state: OfflineState;
      check(options?: { repair?: boolean }): Promise<OfflineState>;
    };
  }
}

function subscribe(listener: () => void) {
  window.addEventListener("carrysync:offline", listener);
  return () => window.removeEventListener("carrysync:offline", listener);
}

const snapshot = () =>
  (document.documentElement.dataset.carrysyncOffline ?? "checking") as OfflineState;

/** Verified offline readiness of this exact build, not just the network state. */
export function useOfflineStatus(): OfflineState {
  return useSyncExternalStore(subscribe, snapshot);
}
