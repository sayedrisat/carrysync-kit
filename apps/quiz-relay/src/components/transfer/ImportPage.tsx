import { useState } from "react";
import type { QuizImportPreview } from "@carrysync/domain/quiz-relay";

import type { QuizRelayService } from "../../services/carrysync";
import type { Page } from "../layout/Sidebar";
import PageHeader from "../layout/PageHeader";
import CameraImport from "./CameraImport";
import PayloadImport from "./PayloadImport";

interface ImportPageProps {
  service: QuizRelayService;
  onNavigate: (page: Page) => void;
}

export default function ImportPage({ service, onNavigate }: ImportPageProps) {
  const [imported, setImported] = useState<QuizImportPreview | null>(null);

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <PageHeader
        title="Scan and import"
        description="Receive a quiz or collect student answers. You review every code before it is saved."
      />

      <CameraImport service={service} onImported={setImported} />

      {imported && (imported.newQuizCount > 0 || imported.newResponseCount > 0) && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--soft-surface)] p-4">
          <p className="text-sm font-semibold text-[var(--text)]">Import saved. What next?</p>

          {imported.newQuizCount > 0 && (
            <button
              type="button"
              onClick={() => onNavigate("student")}
              className="rounded-xl bg-[var(--primary)] px-4 py-2.5 text-sm font-bold text-[#ecffb6] hover:brightness-110"
            >
              Open my quizzes
            </button>
          )}

          {imported.newResponseCount > 0 && (
            <button
              type="button"
              onClick={() => onNavigate("results")}
              className="rounded-xl bg-[var(--primary)] px-4 py-2.5 text-sm font-bold text-[#ecffb6] hover:brightness-110"
            >
              View results
            </button>
          )}
        </div>
      )}

      <PayloadImport onImported={setImported} />
    </div>
  );
}
