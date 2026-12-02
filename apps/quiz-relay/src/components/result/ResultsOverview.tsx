import type { QuizResults } from "@carrysync/domain/quiz-relay";

interface ResultsOverviewProps {
  results: QuizResults;
}

export default function ResultsOverview({ results }: ResultsOverviewProps) {
  const { summary, questionCount } = results;
  const graded = summary.countedCount > 0;

  const stats = [
    { label: "Students graded", value: String(summary.countedCount) },
    { label: "Average score", value: graded ? `${summary.averagePercent}%` : "–" },
    { label: "Highest", value: graded ? `${summary.highestScore}/${questionCount}` : "–" },
    { label: "Lowest", value: graded ? `${summary.lowestScore}/${questionCount}` : "–" },
  ];

  return (
    <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm"
        >
          <dt className="text-sm font-medium text-[var(--muted)]">{stat.label}</dt>
          <dd className="mt-2 text-2xl font-extrabold text-[var(--text)] sm:text-3xl">
            {stat.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
