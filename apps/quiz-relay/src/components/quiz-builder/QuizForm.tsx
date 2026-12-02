import type { FormEvent } from "react";

import { Plus, Send } from "../../../../shared/icons";
import QuestionCard, {
  type BuilderQuestion,
} from "./QuestionCard";

interface QuizFormProps {
  title: string;
  questions: BuilderQuestion[];
  onTitleChange: (title: string) => void;
  onQuestionsChange: (questions: BuilderQuestion[]) => void;
  onSubmit: () => void;
  busy?: boolean;
  status?: string;
}

const MAX_QUESTIONS = 5;

export default function QuizForm({
  title,
  questions,
  onTitleChange,
  onQuestionsChange,
  onSubmit,
  busy = false,
  status,
}: QuizFormProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

  function addQuestion() {
    if (questions.length >= MAX_QUESTIONS) return;

    onQuestionsChange([
      ...questions,
      {
        prompt: "",
        options: ["", ""],
        correctOptionIndex: 0,
      },
    ]);
  }

  function updateQuestion(index: number, updatedQuestion: BuilderQuestion) {
    const updatedQuestions = questions.map((question, questionIndex) =>
      questionIndex === index ? updatedQuestion : question
    );

    onQuestionsChange(updatedQuestions);
  }

  function removeQuestion(index: number) {
    if (questions.length <= 1) return;

    onQuestionsChange(
      questions.filter((_, questionIndex) => questionIndex !== index)
    );
  }

  return (
    <form onSubmit={handleSubmit} className="stagger space-y-5">
      <div>
        <label htmlFor="quiz-title" className="mb-2 block text-sm font-semibold">
          Quiz title
        </label>
        <input
          id="quiz-title"
          type="text"
          value={title}
          onChange={(event) => onTitleChange(event.target.value)}
          maxLength={80}
          placeholder="Solar system check"
          className="field !min-h-14 font-display !text-xl font-bold"
        />
      </div>

      {questions.map((question, index) => (
        <QuestionCard
          key={index}
          question={question}
          index={index}
          onChange={(updatedQuestion) => updateQuestion(index, updatedQuestion)}
          onRemove={() => removeQuestion(index)}
          canRemove={questions.length > 1}
        />
      ))}

      {questions.length < MAX_QUESTIONS ? (
        <button
          type="button"
          onClick={addQuestion}
          className="flex min-h-14 w-full items-center justify-center gap-2.5 rounded-[22px] border-2 border-dashed border-[var(--border)] px-4 text-[15px] font-semibold text-[var(--primary)] hover:border-[var(--primary)] hover:bg-[var(--hover)]"
        >
          <Plus size={20} />
          Add another question
        </button>
      ) : (
        <p className="text-center text-sm text-[var(--muted)]">
          That is the most one QR code can carry: {MAX_QUESTIONS} questions.
        </p>
      )}

      <div>
        {status && (
          <p
            key={status}
            role="status"
            className="shake mb-4 rounded-xl bg-[var(--bad-soft)] px-4 py-3.5 text-[15px] font-medium text-[var(--bad)]"
          >
            {status}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="btn-primary inline-flex w-full items-center justify-center gap-3 rounded-xl px-5 py-4 text-base font-bold"
        >
          <Send size={20} />
          {busy ? "Publishing..." : "Publish quiz"}
        </button>

        <p className="mt-4 text-center text-sm text-[var(--muted)]">
          The correct answers stay on this phone. Students only get the questions.
        </p>
      </div>
    </form>
  );
}
