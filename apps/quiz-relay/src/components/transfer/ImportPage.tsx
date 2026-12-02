import { useState } from "react";
import type { QuizImportPreview } from "@carrysync/domain/quiz-relay";

import type { QuizRelayService } from "../../services/carrysync";
import type { Page } from "../layout/Sidebar";
import CameraImport from "./CameraImport";
import PayloadImport from "./PayloadImport";

interface ImportPageProps {
  service: QuizRelayService;
  onNavigate: (page: Page) => void;
}

export default function ImportPage({ service, onNavigate }: ImportPageProps) {
  const [imported, setImported] = useState<QuizImportPreview | null>(null);

  return (
    <div className="stagger mx-auto w-full max-w-2xl space-y-5">
      <CameraImport service={service} onImported={setImported} />

      {imported && (imported.newQuizCount > 0 || imported.newResponseCount > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] bg-[var(--soft-surface)] p-4">
          <p className="text-[15px] font-semibold">Saved. What next?</p>

          {imported.newQuizCount > 0 && (
            <button
              type="button"
              onClick={() => onNavigate("student")}
              className="btn-primary rounded-xl px-4 py-3 text-[15px] font-bold"
            >
              Open my quizzes
            </button>
          )}

          {imported.newResponseCount > 0 && (
            <button
              type="button"
              onClick={() => onNavigate("results")}
              className="btn-primary rounded-xl px-4 py-3 text-[15px] font-bold"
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
