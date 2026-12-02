/** Meter colour per stock status. Green-teal is fine, amber needs attention. */
export const meterColors = {
  ok: "[--meter-on:var(--primary)]",
  low: "[--meter-on:var(--warn)]",
  out: "[--meter-on:var(--out)]",
  negative: "[--meter-on:var(--out)]",
} as const;
