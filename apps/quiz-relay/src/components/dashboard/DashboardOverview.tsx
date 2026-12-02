import type { TeacherQuizSummary } from "@carrysync/domain/quiz-relay";

import { AssembledIcon, Plus, ScanLine } from "../../../../shared/icons";
import type { IconName } from "../../../../shared/icon-art";
import { NightModules, RollingNumber } from "../../../../shared/motion";
import RecentQuizzes from "./RecentQuizzes";

const steps: { icon: IconName; title: string; text: string }[] = [
  { icon: "PencilLine", title: "Write a quiz", text: "Up to five questions. The correct answers stay on your phone." },
  { icon: "QrCode", title: "Students scan it", text: "Show one QR code to the class. Nobody needs a connection." },
  { icon: "BarChart3", title: "Scan their answers", text: "Each student shows a code back, and you see the scores." },
];

interface DashboardOverviewProps {
  quizzes: TeacherQuizSummary[];
  onCreateQuiz: () => void;
  onScan: () => void;
  onAnswer: (quizId: string) => void;
  onShowResults: (quizId: string) => void;
  onShowQr: (quizId: string, title: string) => void;
}

export default function DashboardOverview({
  quizzes,
  onCreateQuiz,
  onScan,
  onAnswer,
  onShowResults,
  onShowQr,
}: DashboardOverviewProps) {
  const answers = quizzes.reduce((total, quiz) => total + quiz.participantCount, 0);

  return (
    <div className="stagger space-y-6">
      <section className="night rounded-[26px] p-6 sm:p-9">
        <NightModules />

        <h2 className="max-w-[11ch] text-[40px] font-extrabold leading-[0.98] sm:text-6xl">
          {quizzes.length === 0 ? "A quiz that needs no Wi-Fi" : "Ready for class"}
        </h2>

        <ul className="mt-6 flex gap-9">
          <li>
            <span data-testid="quiz-count" className="block font-module text-5xl font-semibold leading-none text-[var(--spark)]">
              <RollingNumber value={quizzes.length} />
            </span>
            <span className="mt-1.5 block text-sm opacity-80">{quizzes.length === 1 ? "quiz" : "quizzes"}</span>
          </li>
          <li>
            <span className="block font-module text-5xl font-semibold leading-none text-[var(--spark)]">
              <RollingNumber value={answers} />
            </span>
            <span className="mt-1.5 block text-sm opacity-80">{answers === 1 ? "answer" : "answers"}</span>
          </li>
        </ul>

        <div className="mt-8 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onCreateQuiz}
            className="btn-spark inline-flex flex-1 items-center justify-center gap-2.5 whitespace-nowrap rounded-xl px-5 py-3.5 text-[15px] font-bold sm:flex-none"
          >
            <Plus size={20} />
            Create a quiz
          </button>

          <button
            type="button"
            onClick={onScan}
            className="btn-night inline-flex flex-1 items-center justify-center gap-2.5 whitespace-nowrap rounded-xl px-5 py-3.5 text-[15px] font-bold sm:flex-none"
          >
            <ScanLine size={20} />
            Scan a QR code
          </button>
        </div>
      </section>

      {quizzes.length === 0 ? (
        <ol className="grid gap-x-8 gap-y-6 px-2 pt-2 md:grid-cols-3">
          {steps.map((step) => (
            <li key={step.title} className="flex gap-5 md:block">
              <AssembledIcon name={step.icon} size={52} className="mt-1 shrink-0 text-[var(--primary)]" />
              <div className="md:mt-4">
                <h3 className="text-lg font-bold">{step.title}</h3>
                <p className="mt-1 text-[15px] text-[var(--muted)]">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <RecentQuizzes
          quizzes={quizzes}
          onAnswer={onAnswer}
          onShowResults={onShowResults}
          onShowQr={onShowQr}
        />
      )}
    </div>
  );
}
