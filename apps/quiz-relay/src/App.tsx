import { useCallback, useState } from "react";

import { Loader, Toast, type ToastMessage } from "../../shared/motion";
import DashboardOverview from "./components/dashboard/DashboardOverview";
import Sidebar, { type Page } from "./components/layout/Sidebar";
import Topbar from "./components/layout/Topbar";
import type { BuilderQuestion } from "./components/quiz-builder/QuestionCard";
import QuizForm from "./components/quiz-builder/QuizForm";
import ResultsPage from "./components/result/ResultsPage";
import StudentPage from "./components/student/StudentPage";
import ImportPage from "./components/transfer/ImportPage";
import QrShareDialog, { type ShareRequest } from "./components/transfer/QrShareDialog";
import { useQuizzes } from "./hooks/useQuizzes";
import { publishErrorText } from "./lib/errors";

const pageTitles: Record<Page, string> = {
  dashboard: "Dashboard",
  create: "New quiz",
  import: "Scan",
  student: "My quizzes",
  results: "Results",
};

const createQuestion = (): BuilderQuestion => ({
  prompt: "",
  options: ["", ""],
  correctOptionIndex: 0,
});

export default function App() {
  const { service, quizzes, error, retry } = useQuizzes();

  // `visit` remounts a page on every navigation, so it always opens fresh.
  const [route, setRoute] = useState<{ page: Page; quizId: string | null; visit: number }>({
    page: "dashboard",
    quizId: null,
    visit: 0,
  });

  const [title, setTitle] = useState("");
  const [questions, setQuestions] = useState<BuilderQuestion[]>([createQuestion()]);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  const [share, setShare] = useState<ShareRequest | null>(null);
  const closeShare = useCallback(() => setShare(null), []);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const clearToast = useCallback(() => setToast(null), []);

  function navigateTo(page: Page, quizId: string | null = null) {
    setRoute((previous) => ({ page, quizId, visit: previous.visit + 1 }));
    window.scrollTo({ top: 0 });
  }

  async function publishQuiz() {
    if (!service) return;

    setBusy(true);
    setStatus("");

    try {
      const { quiz } = await service.publishQuiz({ title, questions });
      setTitle("");
      setQuestions([createQuestion()]);
      navigateTo("dashboard");
      setToast({ id: Date.now(), icon: "Check", title: `${quiz.title} is published`, detail: "Open its QR code to share it." });
    } catch (cause) {
      setStatus(publishErrorText(cause));
    } finally {
      setBusy(false);
    }
  }

  function renderPage() {
    if (!service) {
      return error ? (
        <div role="alert" className="rounded-2xl bg-[var(--bad-soft)] p-5 text-[15px] font-medium text-[var(--bad)]">
          <p>{error}</p>
          <button
            type="button"
            onClick={retry}
            className="btn-quiet mt-4 rounded-xl px-4 py-2.5 font-bold"
          >
            Try again
          </button>
        </div>
      ) : (
        <div className="grid min-h-[320px] place-items-center">
          <Loader label="Opening your quizzes" />
        </div>
      );
    }

    switch (route.page) {
      case "dashboard":
        return (
            <DashboardOverview
              quizzes={quizzes}
              onCreateQuiz={() => navigateTo("create")}
              onScan={() => navigateTo("import")}
              onAnswer={(quizId) => navigateTo("student", quizId)}
              onShowResults={(quizId) => navigateTo("results", quizId)}
              onShowQr={(quizId, quizTitle) =>
                setShare({
                  title: "Share quiz",
                  subtitle: quizTitle,
                  hint: "Students scan this code to receive the quiz. It does not contain the answers.",
                  load: () => service.prepareQuizExport(quizId),
                })
              }
            />
        );

      case "create":
        return (
          <div className="mx-auto w-full max-w-2xl">
            <QuizForm
              title={title}
              questions={questions}
              onTitleChange={setTitle}
              onQuestionsChange={setQuestions}
              onSubmit={() => void publishQuiz()}
              busy={busy}
              status={status}
            />
          </div>
        );

      case "import":
        return <ImportPage service={service} onNavigate={navigateTo} />;

      case "student":
        return (
          <StudentPage
            service={service}
            quizzes={quizzes}
            initialQuizId={route.quizId}
            onScan={() => navigateTo("import")}
            onShare={setShare}
          />
        );

      case "results":
        return (
          <ResultsPage
            service={service}
            quizzes={quizzes}
            initialQuizId={route.quizId}
            onScan={() => navigateTo("import")}
            onCreateQuiz={() => navigateTo("create")}
          />
        );
    }
  }

  return (
    <div className="app-shell min-h-screen">
      <Sidebar activePage={route.page} onNavigate={navigateTo} />

      <div className="min-h-screen pb-28 lg:pb-10 lg:pl-64">
        <Topbar title={pageTitles[route.page]} />

        <main className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-8 sm:py-8">
          <div key={route.visit}>{renderPage()}</div>
        </main>
      </div>

      {share && <QrShareDialog request={share} onClose={closeShare} />}
      {toast && <Toast key={toast.id} toast={toast} onDone={clearToast} />}
    </div>
  );
}
