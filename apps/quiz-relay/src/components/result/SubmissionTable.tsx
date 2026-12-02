import type { SubmissionResult } from "@carrysync/domain/quiz-relay";

import { studentCode } from "../../lib/student-code";

interface SubmissionTableProps {
  submissions: SubmissionResult[];
}

const statusText: Record<SubmissionResult["status"], string> = {
  counted: "Counted",
  superseded: "Not counted: later attempt",
  invalid: "Not counted: does not match quiz",
};

export default function SubmissionTable({ submissions }: SubmissionTableProps) {
  // Counted answers first, best score on top; the original order breaks ties.
  const rows = [...submissions].sort(
    (a, b) =>
      Number(b.status === "counted") - Number(a.status === "counted") || b.score - a.score,
  );

  return (
    <section className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
      <h3 className="border-b border-[var(--border)] px-5 py-4 text-base font-bold text-[var(--text)]">
        Students
      </h3>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-[var(--text)]">
          <thead className="text-xs text-[var(--muted)]">
            <tr>
              <th scope="col" className="px-5 py-3 font-semibold">Student code</th>
              <th scope="col" className="px-5 py-3 font-semibold">Score</th>
              <th scope="col" className="px-5 py-3 font-semibold">Submitted</th>
              <th scope="col" className="px-5 py-3 font-semibold">Status</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[var(--border)]">
            {rows.map((row) => (
              <tr key={row.eventId} className={row.status === "counted" ? "" : "text-[var(--muted)]"}>
                <th scope="row" className="px-5 py-3 font-mono font-semibold">
                  {studentCode(row.participantId)}
                </th>
                <td className="whitespace-nowrap px-5 py-3 font-bold">
                  {row.status === "invalid" ? "–" : `${row.score}/${row.total} (${row.percent}%)`}
                </td>
                <td className="whitespace-nowrap px-5 py-3">
                  {new Date(row.submittedAt).toLocaleString()}
                </td>
                <td className="px-5 py-3">{statusText[row.status]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
