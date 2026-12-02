import type { ReactNode } from "react";
import type { QuizImportPreview } from "@carrysync/domain/quiz-relay";

import { studentCode } from "../../lib/student-code";

interface ImportPreviewProps {
  preview: QuizImportPreview;
  /** Confirm and cancel buttons. */
  children: ReactNode;
}

/** Same review for camera and pasted codes. Nothing is saved until the person confirms. */
export default function ImportPreview({ preview, children }: ImportPreviewProps) {
  return (
    <div className="swap-in mt-4 rounded-[18px] border-[1.5px] border-[var(--primary)] p-4">
      <h3 className="text-lg font-bold">Import review</h3>

      {preview.newEvents.length > 0 && (
        <ul className="stagger mt-3 space-y-2">
          {preview.newEvents.map((event) => (
            <li key={event.id} className="break-words rounded-xl bg-[var(--hover)] px-4 py-3 text-[15px] font-semibold">
              {event.type === "quiz.published"
                ? `Quiz: ${event.data.title}`
                : event.type === "quiz.answered"
                  ? `Answers from student ${studentCode(event.data.participantId)}`
                  : null}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-[var(--muted)]">
        <p>New quizzes: {preview.newQuizCount}</p>
        <p>New responses: {preview.newResponseCount}</p>
        <p>Duplicate events: {preview.duplicateEvents.length}</p>
        <p>Conflicts: {preview.conflicts.length}</p>
      </div>

      {!preview.canImport && (
        <p className="mt-3 text-sm font-medium text-[var(--bad)]">
          A record here conflicts with one already saved, so this code cannot be imported.
        </p>
      )}

      {preview.unmatchedResponseCount > 0 && (
        <p className="mt-3 text-sm font-medium text-[var(--warn)]">
          These answers are for a quiz that is not on this device, so they cannot be graded here.
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-3">{children}</div>
    </div>
  );
}
