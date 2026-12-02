import { useState } from "react";
import type { TeacherQuizSummary } from "@carrysync/domain/quiz-relay";

import { BarChart3, PencilLine, QrCode } from "../../../../shared/icons";

const RECENT_LIMIT = 6;

const actionButton =
  "btn-quiet flex min-h-11 flex-1 items-center justify-center gap-2.5 rounded-xl px-4 text-sm font-bold";

interface RecentQuizzesProps {
  quizzes: TeacherQuizSummary[];
  onAnswer: (quizId: string) => void;
  onShowResults: (quizId: string) => void;
  onShowQr: (quizId: string, title: string) => void;
}

export default function RecentQuizzes({
  quizzes,
  onAnswer,
  onShowResults,
  onShowQr,
}: RecentQuizzesProps) {
  const [showAll, setShowAll] = useState(false);

  return (
    <section>
      <ul className="stagger grid gap-4 md:grid-cols-2">
        {(showAll ? quizzes : quizzes.slice(0, RECENT_LIMIT)).map((quiz) => (
          <li
            key={quiz.quizId}
            className="flex flex-col rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-5"
          >
            <h3 className="break-words text-xl font-bold">{quiz.title}</h3>
            <p className="mt-1.5 text-sm text-[var(--muted)]">
              {quiz.questionCount} {quiz.questionCount === 1 ? "question" : "questions"}
              {" · "}
              {new Date(quiz.publishedAt).toLocaleDateString([], { day: "numeric", month: "short" })}
              {!quiz.publishedByThisDevice && " · received"}
            </p>

            {quiz.status !== "ready" && (
              <p className="mt-3 rounded-lg bg-[var(--warn-soft)] px-3 py-2 text-sm font-medium text-[var(--warn)]">
                Two different quizzes use this ID. Publish it again.
              </p>
            )}

            <p className="mb-5 mt-4 flex items-center gap-2 text-sm font-semibold">
              {quiz.participantCount > 0 && <span className="flex gap-1" aria-hidden="true">
                {Array.from({ length: Math.min(quiz.participantCount, 12) }, (_, index) => (
                  <i key={index} className="h-3 w-3 rounded-[3px] bg-[var(--spark)]" />
                ))}
              </span>}
              {quiz.participantCount === 0
                ? "No answers yet"
                : `${quiz.participantCount} ${quiz.participantCount === 1 ? "answer" : "answers"}`}
            </p>

            <div className="mt-auto flex gap-3">
              <button
                type="button"
                onClick={() => onShowQr(quiz.quizId, quiz.title)}
                disabled={quiz.status !== "ready"}
                className={actionButton}
              >
                <QrCode size={20} />
                QR Code
              </button>

              {quiz.publishedByThisDevice ? (
                <button
                  type="button"
                  onClick={() => onShowResults(quiz.quizId)}
                  disabled={quiz.status !== "ready"}
                  className={actionButton}
                >
                  <BarChart3 size={20} />
                  Results
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onAnswer(quiz.quizId)}
                  disabled={quiz.status !== "ready"}
                  className={actionButton}
                >
                  <PencilLine size={20} />
                  Answer
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>

      {quizzes.length > RECENT_LIMIT && (
        <button
          type="button"
          onClick={() => setShowAll((value) => !value)}
          className="mx-auto mt-4 block rounded-lg px-4 py-2.5 text-sm font-semibold text-[var(--primary)] hover:bg-[var(--hover)]"
        >
          {showAll ? "Show fewer" : `Show all ${quizzes.length} quizzes`}
        </button>
      )}
    </section>
  );
}
