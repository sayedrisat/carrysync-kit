import { useEffect, useState } from "react";
import { DomainError } from "@carrysync/domain";
import type {
  AnswerChoices,
  QuizSummary,
  ResponseRecord,
  StudentQuiz,
} from "@carrysync/domain/quiz-relay";

import { ScanLine } from "../../../../shared/icons";
import { errorText } from "../../lib/errors";
import { studentCode } from "../../lib/student-code";
import type { QuizRelayService } from "../../services/carrysync";
import PageHeader from "../layout/PageHeader";
import type { ShareRequest } from "../transfer/QrShareDialog";
import StudentQuizList from "./StudentQuizList";
import StudentQuizView from "./StudentQuizView";
import SubmissionConfirmation from "./SubmissionConfirmation";

interface StudentPageProps {
  service: QuizRelayService;
  quizzes: QuizSummary[];
  /** Opens this quiz directly, e.g. from the dashboard. */
  initialQuizId: string | null;
  onScan: () => void;
  onShare: (request: ShareRequest) => void;
}

type View =
  | { name: "list" }
  | { name: "attempt"; quiz: StudentQuiz }
  | { name: "submitted"; quiz: StudentQuiz; response: ResponseRecord };

async function loadView(service: QuizRelayService, quizId: string): Promise<View> {
  const quiz = await service.getStudentQuiz(quizId);
  const response = await service.getMySubmission(quizId);
  return response ? { name: "submitted", quiz, response } : { name: "attempt", quiz };
}

export default function StudentPage({
  service,
  quizzes,
  initialQuizId,
  onScan,
  onShare,
}: StudentPageProps) {
  const [view, setView] = useState<View>({ name: "list" });
  const [submittedIds, setSubmittedIds] = useState<ReadonlySet<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // A teacher device never answers its own quizzes.
  const received = quizzes.filter((quiz) => !quiz.publishedByThisDevice);

  useEffect(() => {
    if (!initialQuizId) return;
    let active = true;

    loadView(service, initialQuizId).then(
      (next) => {
        if (active) setView(next);
      },
      (cause: unknown) => {
        if (active) setError(errorText(cause));
      },
    );

    return () => {
      active = false;
    };
  }, [service, initialQuizId]);

  // The quiz list is replaced after every saved answer or import.
  useEffect(() => {
    let active = true;

    Promise.all(
      quizzes.map(async ({ quizId }) => ((await service.getMySubmission(quizId)) ? quizId : null)),
    ).then(
      (ids) => {
        if (active) setSubmittedIds(new Set(ids.filter((id) => id !== null)));
      },
      (cause: unknown) => {
        if (active) setError(errorText(cause));
      },
    );

    return () => {
      active = false;
    };
  }, [service, quizzes]);

  async function open(quizId: string) {
    setError(null);

    try {
      setView(await loadView(service, quizId));
    } catch (cause) {
      setError(errorText(cause));
    }
  }

  async function submit(quiz: StudentQuiz, choices: AnswerChoices) {
    setBusy(true);
    setError(null);

    try {
      const { submission } = await service.submitAnswers(quiz.quizId, choices);
      setView({ name: "submitted", quiz, response: submission });
    } catch (cause) {
      setError(errorText(cause));

      // Already answered, e.g. in another tab: show the saved answers instead.
      if (cause instanceof DomainError && cause.code === "ALREADY_SUBMITTED") {
        const response = await service.getMySubmission(quiz.quizId).catch(() => undefined);
        if (response) setView({ name: "submitted", quiz, response });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {view.name === "list" ? (
        <PageHeader
          description={
            <>
              Your student code is{" "}
              <strong className="font-module text-lg font-semibold tracking-wide text-[var(--text)]">
                {studentCode(service.participantId)}
              </strong>
              . Your teacher sees your score under it.
            </>
          }
          action={
            <button
              type="button"
              onClick={onScan}
              className="btn-spark inline-flex w-full items-center justify-center gap-2.5 rounded-xl px-5 py-3.5 text-[15px] font-bold sm:w-auto"
            >
              <ScanLine size={20} />
              Scan a quiz
            </button>
          }
        />
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setError(null);
            setView({ name: "list" });
          }}
          className="-ml-3 min-h-11 rounded-lg px-3 text-[15px] font-semibold text-[var(--muted)] hover:bg-[var(--hover)]"
        >
          ← All quizzes
        </button>
      )}

      {error && (
        <p role="alert" className="shake rounded-xl bg-[var(--bad-soft)] p-4 text-[15px] font-medium text-[var(--bad)]">
          {error}
        </p>
      )}

      {view.name === "list" && (
        <StudentQuizList
          quizzes={received}
          submittedIds={submittedIds}
          onOpen={(quizId) => void open(quizId)}
        />
      )}

      {view.name === "attempt" && (
        <StudentQuizView
          key={view.quiz.quizId}
          quiz={view.quiz}
          busy={busy}
          onSubmit={(choices) => submit(view.quiz, choices)}
        />
      )}

      {view.name === "submitted" && (
        <SubmissionConfirmation
          title={view.quiz.title}
          response={view.response}
          onShare={() =>
            onShare({
              title: "Share my answers",
              subtitle: view.quiz.title,
              hint: `Let your teacher scan this code. Your student code is ${studentCode(service.participantId)}.`,
              load: () => service.prepareResponseExport(view.quiz.quizId),
            })
          }
        />
      )}
    </div>
  );
}
