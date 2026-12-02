import { useState } from "react";

import DashboardOverview from "./components/dashboard/DashboardOverview";
import PageHeader from "./components/layout/PageHeader";
import Sidebar, { type Page } from "./components/layout/Sidebar";
import Topbar from "./components/layout/Topbar";
import type { BuilderQuestion } from "./components/quiz-builder/QuestionCard";
import QuizForm from "./components/quiz-builder/QuizForm";
import ResultsPage from "./components/result/ResultsPage";
import StudentPage from "./components/student/StudentPage";
import ImportPage from "./components/transfer/ImportPage";
import PayloadImport from "./components/transfer/PayloadImport";
import QrShareDialog, { type ShareRequest } from "./components/transfer/QrShareDialog";
import { useQuizzes } from "./hooks/useQuizzes";
import { publishErrorText } from "./lib/errors";

const pageTitles: Record<Page, string> = {
  dashboard: "Dashboard",
  create: "Quiz builder",
  import: "Import",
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

  const [sidebarOpen, setSidebarOpen] = useState(false);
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

  function navigateTo(page: Page, quizId: string | null = null) {
    setRoute((previous) => ({ page, quizId, visit: previous.visit + 1 }));
    setSidebarOpen(false);
    window.scrollTo({ top: 0 });
  }

  async function publishQuiz() {
    if (!service) return;

    setBusy(true);
    setStatus("");

    try {
      await service.publishQuiz({ title, questions });
      setTitle("");
      setQuestions([createQuestion()]);
      navigateTo("dashboard");
    } catch (cause) {
      setStatus(publishErrorText(cause));
    } finally {
      setBusy(false);
    }
  }

  function renderPage() {
    if (!service) {
      return error ? (
        <div role="alert" className="rounded-xl bg-red-100 p-5 text-sm text-red-700">
          <p>{error}</p>
          <button
            type="button"
            onClick={retry}
            className="mt-3 rounded-lg border border-red-300 px-4 py-2 font-semibold"
          >
            Try again
          </button>
        </div>
      ) : (
        <p className="py-16 text-center text-sm text-[var(--muted)]">Loading QuizRelay...</p>
      );
    }

    switch (route.page) {
      case "dashboard":
        return (
          <div className="space-y-8">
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

            <PayloadImport />
          </div>
        );

      case "create":
        return (
          <div className="mx-auto w-full max-w-5xl space-y-6">
            <PageHeader
              title="Create a new quiz"
              description="Add your questions, set the correct answers, and publish your quiz when it is ready."
            />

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
    <div className="app-shell min-h-screen bg-[var(--background)] text-[var(--text)]">
      <Sidebar
        activePage={route.page}
        onNavigate={navigateTo}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="min-h-screen lg:pl-64">
        <Topbar
          title={pageTitles[route.page]}
          onMenuClick={() => setSidebarOpen(true)}
          onCreateQuiz={() => navigateTo("create")}
        />

        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-8 sm:py-8">
          <div key={route.visit} className="page-content">
            {renderPage()}
          </div>
        </main>
      </div>

      {share && <QrShareDialog request={share} onClose={() => setShare(null)} />}
    </div>
  );
}
