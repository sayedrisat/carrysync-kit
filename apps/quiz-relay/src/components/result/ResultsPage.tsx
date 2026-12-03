import { useEffect, useState } from "react";
import { toCsv } from "@carrysync/domain";
import type { QuizResults, TeacherQuizSummary } from "@carrysync/domain/quiz-relay";

import { AssembledIcon, Download, ScanLine } from "../../../../shared/icons";
import { downloadCsv, formatLocalDateTime, localDateStamp } from "../../../../shared/download";
import { Loader } from "../../../../shared/motion";
import { errorText } from "../../lib/errors";
import { studentCode } from "../../lib/student-code";
import type { QuizRelayService } from "../../services/carrysync";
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

  function downloadResultsCsv(results: QuizResults) {
    // Counted submissions only: one row per student, in graded order.
    const headers = [
      "Student",
      "Score",
      "Total",
      "Percent",
      "Submitted at",
      ...results.questions.map((_, index) => `Q${index + 1}`),
    ];
    const rows = results.counted.map((submission) => [
      // "Student " keeps Excel from turning a bare code like 00123456 into a number.
      `Student ${studentCode(submission.participantId)}`,
      submission.score,
      submission.total,
      submission.percent,
      formatLocalDateTime(new Date(submission.submittedAt)),
      ...submission.answers.map((answer) => (answer.isCorrect ? "Correct" : "Wrong")),
    ]);
    downloadCsv(
      `quiz-results-${results.quizId}-${localDateStamp()}.csv`,
      toCsv(headers, rows),
    );
  }

  const scanButton = (
    <button
      type="button"
      onClick={onScan}
      className="btn-primary inline-flex w-full items-center justify-center gap-2.5 rounded-xl px-5 py-3.5 text-[15px] font-bold sm:w-auto"
    >
      <ScanLine size={20} />
      Scan answers
    </button>
  );

  if (!selected) {
    return (
      <div className="flex flex-col items-center rounded-[22px] border border-[var(--border)] bg-[var(--surface)] px-6 py-12 text-center">
        <AssembledIcon name="BarChart3" size={80} className="text-[var(--primary)]" />
        <h2 className="mt-5 text-lg font-bold">No published quizzes</h2>
        <p className="mt-1 max-w-sm text-sm text-[var(--muted)]">
          Only the phone that published a quiz can grade it, and that quiz shows up here.
        </p>
        <button
          type="button"
          onClick={onCreateQuiz}
          className="btn-primary mt-6 rounded-xl px-6 py-3.5 text-[15px] font-bold"
        >
          Create a quiz
        </button>
      </div>
    );
  }

  return (
    <div className="stagger mx-auto max-w-4xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="block min-w-0 flex-1 text-sm font-semibold">
          Quiz
          <select
            value={selected.quizId}
            onChange={(event) => setChosenId(event.target.value)}
            className="field mt-2 font-semibold"
          >
            {own.map((quiz) => (
              <option key={quiz.quizId} value={quiz.quizId}>
                {quiz.title} ({new Date(quiz.publishedAt).toLocaleDateString()})
              </option>
            ))}
          </select>
        </label>
        {scanButton}
      </div>

      {unmatched > 0 && (
        <p className="rounded-xl bg-[var(--warn-soft)] p-4 text-[15px] font-medium text-[var(--warn)]">
          {unmatched} {unmatched === 1 ? "answer set is" : "answer sets are"} for a quiz that is not on this device.
        </p>
      )}

      {current === null ? (
        <div className="grid place-items-center py-16">
          <Loader label="Grading" />
        </div>
      ) : "error" in current ? (
        <p role="alert" className="rounded-xl bg-[var(--bad-soft)] p-4 text-[15px] font-medium text-[var(--bad)]">
          {current.error}
        </p>
      ) : (
        <>
          <ResultsOverview results={current.results} />

          {current.results.counted.length > 0 && (
            <button
              type="button"
              onClick={() => downloadResultsCsv(current.results)}
              className="btn-quiet inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold sm:w-auto"
            >
              <Download size={18} />
              Download CSV
            </button>
          )}

          {current.results.submissions.length === 0 ? (
            <p className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] px-6 py-8 text-center text-[15px] text-[var(--muted)]">
              No answers yet. Ask students to tap “Share my answers”, then scan their codes.
            </p>
          ) : (
            <>
              <SubmissionTable submissions={current.results.submissions} />
              <QuestionAnalytics questions={current.results.questions} />
            </>
          )}
        </>
      )}
    </div>
  );
}
