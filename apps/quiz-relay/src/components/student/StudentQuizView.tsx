import { useCallback, useState } from "react";
import type {
  StudentQuiz,
  AnswerChoices,
} from "@carrysync/domain/quiz-relay";

import { Sheet } from "../../../../shared/motion";
import AnswerOption from "./AnswerOption";

const letters = ["A", "B", "C", "D"];

interface StudentQuizViewProps {
  quiz: StudentQuiz;
  onSubmit: (choices: AnswerChoices) => Promise<void>;
  busy?: boolean;
}

export default function StudentQuizView({
  quiz,
  onSubmit,
  busy = false,
}: StudentQuizViewProps) {
  const [choices, setChoices] = useState<Record<string, number>>({});
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const stopConfirming = useCallback(() => setConfirming(false), []);

  const question = quiz.questions[currentQuestion];
  const total = quiz.questions.length;
  const answered = Object.keys(choices).length;

  if (!question) return null;

  return (
    <section className="mx-auto w-full max-w-2xl">
      <p className="break-words text-[15px] font-semibold text-[var(--muted)]">{quiz.title}</p>

      {/* One block per question; tap a block to go to it. */}
      <div className="mt-3 flex gap-2" role="group" aria-label="Questions">
        {quiz.questions.map((item, index) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setCurrentQuestion(index)}
            aria-label={`Question ${index + 1}${item.id in choices ? ", answered" : ""}`}
            aria-current={index === currentQuestion ? "step" : undefined}
            className="flex-1 py-2.5"
          >
            <span
              className={`block h-3 rounded-[4px] transition-colors duration-300 ${
                item.id in choices
                  ? "bg-[var(--spark)]"
                  : index === currentQuestion
                    ? "bg-[var(--primary)]"
                    : "bg-[var(--border)]"
              }`}
            />
          </button>
        ))}
      </div>

      <div key={question.id} className="swap-in mt-6">
        <h2 className="break-words text-[28px] font-extrabold leading-tight sm:text-4xl">
          {question.prompt}
        </h2>

        <div className="stagger mt-7 space-y-4">
          {question.options.map((option, index) => (
            <div key={index}>
              <AnswerOption
                letter={letters[index] ?? String(index + 1)}
                label={option}
                selected={choices[question.id] === index}
                disabled={busy}
                onClick={() => setChoices((previous) => ({ ...previous, [question.id]: index }))}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="mt-9 flex gap-3">
        {total > 1 && (
          <button
            type="button"
            disabled={currentQuestion === 0 || busy}
            onClick={() => setCurrentQuestion((value) => value - 1)}
            className="btn-quiet rounded-xl px-5 py-3.5 text-[15px] font-bold"
          >
            Back
          </button>
        )}

        {currentQuestion < total - 1 ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => setCurrentQuestion((value) => value + 1)}
            className="btn-primary flex-1 rounded-xl px-5 py-3.5 text-[15px] font-bold"
          >
            Next question
          </button>
        ) : (
          <button
            type="button"
            disabled={answered !== total || busy}
            onClick={() => setConfirming(true)}
            className="btn-primary flex-1 rounded-xl px-6 py-3.5 text-[15px] font-bold"
          >
            {busy ? "Saving..." : "Submit answers"}
          </button>
        )}
      </div>

      {confirming && (
        <Sheet labelledBy="submit-title" onClose={stopConfirming} className="sm:max-w-md">
          {(close) => (
            <>
              <h2 id="submit-title" className="text-2xl font-extrabold">Submit your answers?</h2>
              <p className="mt-2 text-[15px] text-[var(--muted)]">
                You can answer this quiz only once on this phone.
              </p>
              <div className="mt-6 flex gap-3">
                <button type="button" onClick={close} className="btn-quiet flex-1 rounded-xl px-4 py-3.5 text-[15px] font-bold">
                  Check again
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setConfirming(false);
                    void onSubmit(choices);
                  }}
                  className="btn-primary flex-1 rounded-xl px-4 py-3.5 text-[15px] font-bold"
                >
                  Yes, submit
                </button>
              </div>
            </>
          )}
        </Sheet>
      )}
    </section>
  );
}
