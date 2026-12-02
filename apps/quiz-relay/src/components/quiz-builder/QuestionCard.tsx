import { Plus, Trash2 } from "../../../../shared/icons";
import OptionInput from "./OptionInput";

export interface BuilderQuestion {
  prompt: string;
  options: string[];
  correctOptionIndex: number;
}

interface QuestionCardProps {
  question: BuilderQuestion;
  index: number;
  onChange: (question: BuilderQuestion) => void;
  onRemove: () => void;
  canRemove: boolean;
}

export default function QuestionCard({
  question,
  index,
  onChange,
  onRemove,
  canRemove,
}: QuestionCardProps) {
  function updatePrompt(prompt: string) {
    onChange({ ...question, prompt });
  }

  function updateOption(optionIndex: number, value: string) {
    const options = [...question.options];
    options[optionIndex] = value;

    onChange({ ...question, options });
  }

  function selectCorrectOption(optionIndex: number) {
    onChange({
      ...question,
      correctOptionIndex: optionIndex,
    });
  }

  function addOption() {
    if (question.options.length >= 4) return;

    onChange({
      ...question,
      options: [...question.options, ""],
    });
  }

  function removeOption(optionIndex: number) {
    if (question.options.length <= 2) return;

    const options = question.options.filter(
      (_, i) => i !== optionIndex
    );

    let correctOptionIndex = question.correctOptionIndex;

    if (optionIndex === correctOptionIndex) {
      correctOptionIndex = Math.min(optionIndex, options.length - 1);
    } else if (optionIndex < correctOptionIndex) {
      correctOptionIndex -= 1;
    }

    onChange({
      ...question,
      options,
      correctOptionIndex,
    });
  }

  return (
    <article className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6">
      <div className="mb-3 flex min-h-11 items-center justify-between gap-3">
        <h3 className="font-module text-2xl font-semibold text-[var(--spark-deep)]">
          Question {index + 1}
        </h3>

        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove question ${index + 1}`}
            title="Remove question"
            className="grid h-11 w-11 place-items-center rounded-lg text-[var(--muted)] hover:bg-[var(--bad-soft)] hover:text-[var(--bad)]"
          >
            <Trash2 size={15} />
          </button>
        )}
      </div>

      <label htmlFor={`question-${index}`} className="sr-only">
        Question text
      </label>
      <textarea
        id={`question-${index}`}
        value={question.prompt}
        onChange={(event) => updatePrompt(event.target.value)}
        maxLength={200}
        rows={2}
        placeholder="What do you want to ask?"
        className="field resize-y font-display !text-lg font-semibold"
      />

      <p className="mb-2.5 mt-5 text-sm text-[var(--muted)]">
        Tap a letter to mark the correct answer.
      </p>

      <div className="space-y-2.5">
        {question.options.map((option, optionIndex) => (
          <OptionInput
            key={optionIndex}
            option={option}
            index={optionIndex}
            isCorrect={question.correctOptionIndex === optionIndex}
            onChange={(value) => updateOption(optionIndex, value)}
            onSelectCorrect={() => selectCorrectOption(optionIndex)}
            onRemove={() => removeOption(optionIndex)}
            canRemove={question.options.length > 2}
          />
        ))}
      </div>

      {question.options.length < 4 && (
        <button
          type="button"
          onClick={addOption}
          className="mt-3 inline-flex min-h-11 items-center gap-2.5 rounded-lg px-3 text-sm font-semibold text-[var(--primary)] hover:bg-[var(--hover)]"
        >
          <Plus size={15} />
          Add option
        </button>
      )}
    </article>
  );
}
