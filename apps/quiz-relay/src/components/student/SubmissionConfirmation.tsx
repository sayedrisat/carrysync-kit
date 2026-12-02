import type { ResponseRecord } from "@carrysync/domain/quiz-relay";

import { AssembledIcon, QrCode } from "../../../../shared/icons";
import { NightModules } from "../../../../shared/motion";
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
    <section className="night swap-in mx-auto max-w-xl rounded-[26px] p-6 sm:p-9">
      <NightModules />

      <AssembledIcon name="Check" size={84} className="text-[var(--spark)]" />

      <h2 className="mt-5 text-3xl font-extrabold sm:text-4xl">Answers saved</h2>
      <p className="mt-2 break-words text-[15px] opacity-80">
        {title}, {new Date(response.submittedAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}
      </p>

      <div className="mt-7">
        <span className="block text-sm opacity-80">Your student code</span>
        <strong className="mt-1 block font-module text-[40px] font-semibold leading-none tracking-wide text-[var(--spark)]">
          {studentCode(response.participantId)}
        </strong>
        <p className="mt-2 text-sm opacity-80">Tell it to your teacher. Your score appears under this code.</p>
      </div>

      <button
        type="button"
        onClick={onShare}
        className="btn-spark mt-8 inline-flex w-full items-center justify-center gap-2.5 rounded-xl px-5 py-4 text-base font-bold"
      >
        <QrCode size={20} />
        Share my answers
      </button>
    </section>
  );
}
