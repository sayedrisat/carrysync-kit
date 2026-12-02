import type { SubmissionResult } from "@carrysync/domain/quiz-relay";

import { studentCode } from "../../lib/student-code";

interface SubmissionTableProps {
  submissions: SubmissionResult[];
}

const notCounted = {
  superseded: "Later attempt, not counted",
  invalid: "Does not match the quiz, not counted",
};

export default function SubmissionTable({ submissions }: SubmissionTableProps) {
  // Counted answers first, best score on top; the original order breaks ties.
  const rows = [...submissions].sort(
    (a, b) =>
      Number(b.status === "counted") - Number(a.status === "counted") || b.score - a.score,
  );

  return (
    <section className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
      <h2 className="text-lg font-bold">Students</h2>

      <table className="mt-2 w-full text-left">
        <thead className="sr-only">
          <tr>
            <th scope="col">Student code</th>
            <th scope="col">Answers</th>
            <th scope="col">Score</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-[var(--border)]">
          {rows.map((row) => (
            <tr key={row.eventId} className={row.status === "counted" ? "" : "text-[var(--muted)]"}>
              <th scope="row" className="py-3.5 pr-3 font-normal">
                <span className="block font-module text-xl font-semibold tracking-wide">
                  {studentCode(row.participantId)}
                </span>
                <span className="block text-[13px] text-[var(--muted)]">
                  {row.status === "counted"
                    ? new Date(row.submittedAt).toLocaleString([], { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })
                    : notCounted[row.status]}
                </span>
              </th>

              {/* One block per question, in order: filled means correct. */}
              <td className="py-3.5 pr-3 max-[420px]:hidden">
                <span className="flex gap-1.5">
                  {row.status === "counted" &&
                    row.answers.map((answer) => (
                      <i
                        key={answer.questionId}
                        className={`h-5 w-5 rounded-[5px] ${answer.isCorrect ? "bg-[var(--good)]" : "bg-[var(--bad-soft)] ring-1 ring-inset ring-[var(--bad)]"}`}
                      >
                        <span className="sr-only">{answer.isCorrect ? "Correct" : "Wrong"}</span>
                      </i>
                    ))}
                </span>
              </td>

              <td className="whitespace-nowrap py-3.5 text-right">
                {row.status === "invalid" ? (
                  "–"
                ) : (
                  <>
                    <strong className="font-display text-xl font-bold">{row.score}/{row.total}</strong>{" "}
                    <span className="text-sm text-[var(--muted)]">({row.percent}%)</span>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
