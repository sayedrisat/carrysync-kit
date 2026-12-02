import type { QuizSummary } from "@carrysync/domain/quiz-relay";

import { AssembledIcon, Check } from "../../../../shared/icons";

interface StudentQuizListProps {
  quizzes: QuizSummary[];
  submittedIds: ReadonlySet<string>;
  onOpen: (quizId: string) => void;
}

export default function StudentQuizList({
  quizzes,
  submittedIds,
  onOpen,
}: StudentQuizListProps) {
  if (quizzes.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-[22px] border border-[var(--border)] bg-[var(--surface)] px-6 py-12 text-center">
        <AssembledIcon name="FileQuestion" size={80} className="text-[var(--primary)]" />
        <h2 className="mt-5 text-lg font-bold">No quizzes available</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">Scan your teacher's QR code to get one.</p>
      </div>
    );
  }

  return (
    <ul className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {quizzes.map((quiz) => {
        const submitted = submittedIds.has(quiz.quizId);

        return (
          <li
            key={quiz.quizId}
            className="flex flex-col rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-5"
          >
            <h2 className="break-words text-xl font-bold">{quiz.title}</h2>
            <p className="mb-5 mt-1.5 flex items-center gap-2 text-sm text-[var(--muted)]">
              {quiz.status !== "ready" ? (
                "Ask your teacher for a new copy"
              ) : submitted ? (
                <span className="inline-flex items-center gap-2 font-semibold text-[var(--good)]">
                  <Check size={15} /> Answered
                </span>
              ) : (
                `${quiz.questionCount} ${quiz.questionCount === 1 ? "question" : "questions"}`
              )}
            </p>

            <button
              type="button"
              onClick={() => onOpen(quiz.quizId)}
              disabled={quiz.status !== "ready"}
              className={`mt-auto w-full rounded-xl px-4 py-3.5 text-[15px] font-bold ${submitted ? "btn-quiet" : "btn-primary"}`}
            >
              {submitted ? "View submission" : "Answer quiz"}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
