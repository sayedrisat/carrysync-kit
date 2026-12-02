import { Check, Trash2 } from "../../../../shared/icons";

interface OptionInputProps {
  option: string;
  index: number;
  isCorrect: boolean;
  onChange: (value: string) => void;
  onSelectCorrect: () => void;
  onRemove: () => void;
  canRemove: boolean;
}

const letters = ["A", "B", "C", "D"];

export default function OptionInput({
  option,
  index,
  isCorrect,
  onChange,
  onSelectCorrect,
  onRemove,
  canRemove,
}: OptionInputProps) {
  return (
    <div
      className={`flex items-center gap-1.5 rounded-xl border-[1.5px] p-1.5 transition-colors duration-200 has-[input:focus]:border-[var(--primary)] ${
        isCorrect
          ? "border-[var(--spark-deep)] bg-[color-mix(in_srgb,var(--spark)_18%,var(--surface))]"
          : "border-[var(--border)] bg-[var(--surface)]"
      }`}
    >
      <button
        type="button"
        onClick={onSelectCorrect}
        aria-label={isCorrect ? "Correct answer selected" : "Mark as correct answer"}
        aria-pressed={isCorrect}
        title="Mark as correct answer"
        className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg font-module text-xl ${
          isCorrect
            ? "bg-[var(--spark)] text-[var(--on-spark)]"
            : "bg-[var(--hover)] text-[var(--muted)] hover:text-[var(--primary)]"
        }`}
      >
        {isCorrect ? <Check size={20} className="swap-in" /> : (letters[index] ?? index + 1)}
      </button>

      <input
        type="text"
        value={option}
        onChange={(event) => onChange(event.target.value)}
        maxLength={80}
        placeholder={`Option ${letters[index] ?? index + 1}`}
        aria-label={`Option ${index + 1}`}
        className="min-w-0 flex-1 rounded-md bg-transparent px-2 py-2.5 text-base font-medium outline-none placeholder:text-[var(--muted)]"
      />

      {canRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove option ${index + 1}`}
          title="Remove option"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-[var(--muted)] hover:bg-[var(--bad-soft)] hover:text-[var(--bad)]"
        >
          <Trash2 size={15} />
        </button>
      )}
    </div>
  );
}
