import { useEffect, useState } from "react";
import type { QuizResults, TeacherQuizSummary } from "@carrysync/domain/quiz-relay";

import { errorText } from "../../lib/errors";
import type { QuizRelayService } from "../../services/carrysync";
import PageHeader from "../layout/PageHeader";
import QuestionAnalytics from "./QuestionAnalytics";
import ResultsOverview from "./ResultsOverview";
import SubmissionTable from "./SubmissionTable";

interface ResultsPageProps {
  service: QuizRelayService;
  quizzes: TeacherQuizSummary[];
  initialQuizId: string | null;
  onScan: () => void;
  onCreateQuiz: () => void;
}

type Loaded = { quizId: string; results: QuizResults } | { quizId: string; error: string };

const scanButton =
  "rounded-xl bg-[var(--primary)] px-5 py-3 text-sm font-bold text-[#ecffb6] hover:brightness-110";

export default function ResultsPage({
  service,
  quizzes,
  initialQuizId,
  onScan,
  onCreateQuiz,
}: ResultsPageProps) {
  const own = quizzes.filter((quiz) => quiz.publishedByThisDevice || quiz.hasAnswerKey);
  const [chosenId, setChosenId] = useState(initialQuizId);
  const selected = own.find((quiz) => quiz.quizId === chosenId) ?? own[0];
  const selectedId = selected?.quizId;

  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [unmatched, setUnmatched] = useState(0);

  // `quizzes` changes after every import, so new answers are graded immediately.
  useEffect(() => {
    if (!selectedId) return;
    let active = true;

    service.getResults(selectedId).then(
      (results) => {
        if (active) setLoaded({ quizId: selectedId, results });
      },
      (cause: unknown) => {
        if (active) setLoaded({ quizId: selectedId, error: errorText(cause) });
      },
    );

    return () => {
      active = false;
    };
  }, [service, selectedId, quizzes]);

  useEffect(() => {
    let active = true;

    service.listUnmatchedResponses().then(
      (responses) => {
        if (active) setUnmatched(responses.length);
      },
      () => {
        // Only an extra hint; the results above report storage problems.
      },
    );

    return () => {
      active = false;
    };
  }, [service, quizzes]);

  const current = loaded?.quizId === selectedId ? loaded : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Quiz results"
        description="Scan each student's answer code, then see scores here. Only the device that published a quiz can grade it."
        action={
          <button type="button" onClick={onScan} className={scanButton}>
            Scan answers
          </button>
        }
      />

      {unmatched > 0 && (
        <p className="rounded-xl bg-amber-100 p-4 text-sm font-medium text-amber-800">
          {unmatched} {unmatched === 1 ? "answer set is" : "answer sets are"} for a quiz that is not on this device.
        </p>
      )}

      {!selected ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] px-6 py-12 text-center">
          <h3 className="text-lg font-semibold text-[var(--text)]">No published quizzes</h3>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Results appear here for quizzes published on this device.
          </p>
          <button type="button" onClick={onCreateQuiz} className={`mt-5 ${scanButton}`}>
            Create a quiz
          </button>
        </div>
      ) : (
        <>
          <label className="block text-xs font-bold text-[var(--text)]">
            Quiz
            <select
              value={selected.quizId}
              onChange={(event) => setChosenId(event.target.value)}
              className="mt-2 block w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm font-medium text-[var(--text)] outline-none focus:border-[var(--primary)]"
            >
              {own.map((quiz) => (
                <option key={quiz.quizId} value={quiz.quizId}>
                  {quiz.title} ({new Date(quiz.publishedAt).toLocaleDateString()})
                </option>
              ))}
            </select>
          </label>

          {current === null ? (
            <p className="text-sm text-[var(--muted)]">Loading results...</p>
          ) : "error" in current ? (
            <p role="alert" className="rounded-xl bg-red-100 p-4 text-sm font-medium text-red-700">
              {current.error}
            </p>
          ) : (
            <>
              <ResultsOverview results={current.results} />

              {current.results.submissions.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] px-6 py-10 text-center text-sm text-[var(--muted)]">
                  No answers collected yet. Ask students to open “Share my answers”, then scan their codes.
                </p>
              ) : (
                <>
                  <SubmissionTable submissions={current.results.submissions} />
                  <QuestionAnalytics questions={current.results.questions} />
                </>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
