import { Check } from "../../../../shared/icons";

interface AnswerOptionProps {
  letter: string;
  label: string;
  selected: boolean;
  disabled?: boolean;
  onClick: () => void;
}

export default function AnswerOption({
  letter,
  label,
  selected,
  disabled = false,
  onClick,
}: AnswerOptionProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-pressed={selected}
      className={`flex w-full items-center gap-4 rounded-2xl p-4 text-left text-[17px] font-semibold ${
        selected ? "btn-spark" : "btn-quiet"
      }`}
    >
      <span
        aria-hidden="true"
        className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg font-module text-xl ${
          selected ? "bg-[var(--on-spark)] text-[var(--spark)]" : "bg-[var(--hover)] text-[var(--muted)]"
        }`}
      >
        {selected ? <Check size={20} className="swap-in" /> : letter}
      </span>
      <span className="min-w-0 break-words">{label}</span>
    </button>
  );
}
