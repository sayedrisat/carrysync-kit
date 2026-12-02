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
    <div className="mt-4 rounded-xl border border-[var(--border)] p-4">
      <h3 className="font-semibold text-[var(--text)]">Import review</h3>

      <div className="mt-2 space-y-1 text-sm text-[var(--muted)]">
        <p>New quizzes: {preview.newQuizCount}</p>
        <p>New responses: {preview.newResponseCount}</p>
        <p>Duplicate events: {preview.duplicateEvents.length}</p>
        <p>Conflicts: {preview.conflicts.length}</p>
      </div>

      {preview.newEvents.length > 0 && (
        <ul className="mt-3 space-y-1 text-sm font-medium text-[var(--text)]">
          {preview.newEvents.map((event) => (
            <li key={event.id} className="break-words">
              {event.type === "quiz.published"
                ? `Quiz: ${event.data.title}`
                : event.type === "quiz.answered"
                  ? `Answers from student ${studentCode(event.data.participantId)}`
                  : null}
            </li>
          ))}
        </ul>
      )}

      {!preview.canImport && (
        <p className="mt-3 text-sm font-medium text-red-700">
          A record here conflicts with one already saved, so this code cannot be imported.
        </p>
      )}

      {preview.unmatchedResponseCount > 0 && (
        <p className="mt-3 text-sm font-medium text-amber-800">
          These answers are for a quiz that is not on this device, so they cannot be graded here.
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-3">{children}</div>
    </div>
  );
}
