import type { QuestionStat } from "@carrysync/domain/quiz-relay";

interface QuestionAnalyticsProps {
  questions: QuestionStat[];
}

export default function QuestionAnalytics({ questions }: QuestionAnalyticsProps) {
  return (
    <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
      <h3 className="text-base font-bold text-[var(--text)]">Question by question</h3>

      <ol className="mt-4 space-y-6">
        {questions.map((question, index) => (
          <li key={question.questionId}>
            <div className="flex items-start justify-between gap-4">
              <p className="min-w-0 break-words text-sm font-semibold text-[var(--text)]">
                {index + 1}. {question.prompt}
              </p>
              <p className="shrink-0 text-sm font-bold text-[var(--text)]">
                {Math.round(question.correctRate * 100)}% correct
              </p>
            </div>

            <ul className="mt-3 space-y-2">
              {question.options.map((option, optionIndex) => {
                const count = question.optionCounts[optionIndex] ?? 0;
                const share = question.answeredCount === 0 ? 0 : (count / question.answeredCount) * 100;
                const isCorrect = optionIndex === question.correctOptionIndex;

                return (
                  <li key={optionIndex} className="text-xs text-[var(--text)]">
                    <div className="flex justify-between gap-3">
                      <span className={`min-w-0 break-words ${isCorrect ? "font-bold" : ""}`}>
                        {option}
                        {isCorrect && " ✓ correct answer"}
                      </span>
                      <span className="shrink-0">
                        {count} {count === 1 ? "answer" : "answers"}
                      </span>
                    </div>

                    <div aria-hidden="true" className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--hover)]">
                      <div
                        className={`h-full rounded-full ${isCorrect ? "bg-[var(--primary)]" : "bg-[var(--muted)]/50"}`}
                        style={{ width: `${share}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  );
}
