import type { ResponseRecord } from "@carrysync/domain/quiz-relay";

import { studentCode } from "../../lib/student-code";

interface SubmissionConfirmationProps {
  title: string;
  response: ResponseRecord;
  onShare: () => void;
}

export default function SubmissionConfirmation({
  title,
  response,
  onShare,
}: SubmissionConfirmationProps) {
  return (
    <section className="mx-auto max-w-xl rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 text-center sm:p-8">
      <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[var(--soft-surface)] text-4xl text-[var(--accent)]">
        ✓
      </div>

      <span className="rounded-full bg-[var(--hover)] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
        Answers saved
      </span>

      <h2 className="mt-5 break-words text-2xl font-bold text-[var(--text)]">
        {title}
      </h2>

      <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
        Your answers are saved on this device. Show them to your teacher as a QR code.
      </p>

      <div className="my-7 rounded-2xl bg-[var(--hover)] p-5 text-left">
        <div className="flex justify-between gap-3 py-2 text-sm">
          <span className="text-[var(--muted)]">Your student code</span>
          <strong className="font-mono text-[var(--text)]">
            {studentCode(response.participantId)}
          </strong>
        </div>

        <div className="flex justify-between gap-3 py-2 text-sm">
          <span className="text-[var(--muted)]">Questions answered</span>
          <strong className="text-[var(--text)]">
            {response.answers.length}
          </strong>
        </div>

        <div className="flex justify-between gap-3 py-2 text-sm">
          <span className="text-[var(--muted)]">Submitted</span>
          <strong className="text-[var(--text)]">
            {new Date(response.submittedAt).toLocaleString()}
          </strong>
        </div>
      </div>

      <button
        type="button"
        onClick={onShare}
        className="w-full rounded-xl bg-[var(--primary)] px-5 py-4 font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
      >
        Share my answers
      </button>

      <p className="mt-4 text-xs text-[var(--muted)]">
        Your teacher grades the quiz and sees your score under your student code.
      </p>
    </section>
  );
}
