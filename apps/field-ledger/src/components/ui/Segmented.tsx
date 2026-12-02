import type { CSSProperties, ReactNode } from "react";

interface Option<Value extends string> {
  value: Value;
  label: ReactNode;
  disabled?: boolean;
}

interface SegmentedProps<Value extends string> {
  label: string;
  value: Value;
  options: readonly Option<Value>[];
  onChange: (value: Value) => void;
}

/** A few exclusive choices with a highlight that slides to the chosen one. */
export function Segmented<Value extends string>({ label, value, options, onChange }: SegmentedProps<Value>) {
  const index = options.findIndex((option) => option.value === value);

  return (
    <div
      role="group"
      aria-label={label}
      className="relative grid rounded-xl bg-[var(--hover)] p-1"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-1 left-1 rounded-lg bg-[var(--surface)] shadow-sm transition-transform duration-300 ease-[var(--ease-smooth-out)]"
        style={{ width: `calc((100% - 8px) / ${options.length})`, transform: `translateX(${index * 100}%)` } as CSSProperties}
      />

      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          disabled={option.disabled}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={`relative flex min-h-11 items-center justify-center gap-2.5 rounded-lg px-4 text-sm font-semibold disabled:opacity-40 ${
            option.value === value ? "text-[var(--text)]" : "text-[var(--muted)]"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
