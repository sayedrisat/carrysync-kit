import type { QuestionStat } from "@carrysync/domain/quiz-relay";

import { Check } from "../../../../shared/icons";
import { ModuleMeter } from "../../../../shared/motion";

interface QuestionAnalyticsProps {
  questions: QuestionStat[];
}

export default function QuestionAnalytics({ questions }: QuestionAnalyticsProps) {
  return (
    <section className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
      <h2 className="text-lg font-bold">Question by question</h2>

      <ol className="mt-5 space-y-8">
        {questions.map((question, index) => (
          <li key={question.questionId}>
            <div className="flex items-baseline justify-between gap-4">
              <p className="min-w-0 break-words font-display text-[17px] font-bold">
                {index + 1}. {question.prompt}
              </p>
              <p className="shrink-0 text-sm font-semibold">
                {Math.round(question.correctRate * 100)}% correct
              </p>
            </div>

            <ul className="mt-4 space-y-3.5">
              {question.options.map((option, optionIndex) => {
                const count = question.optionCounts[optionIndex] ?? 0;
                const correct = optionIndex === question.correctOptionIndex;

                return (
                  <li key={optionIndex}>
                    <div className="mb-1.5 flex justify-between gap-3 text-sm">
                      <span className={`flex min-w-0 items-center gap-2 break-words ${correct ? "font-bold text-[var(--good)]" : ""}`}>
                        {correct && <Check size={15} />}
                        {option}
                        {correct && <span className="sr-only">(correct answer)</span>}
                      </span>
                      <span className="shrink-0 text-[var(--muted)]">
                        {count} {count === 1 ? "answer" : "answers"}
                      </span>
                    </div>
                    <ModuleMeter
                      value={count}
                      max={question.answeredCount}
                      blocks={20}
                      className={correct ? "[--meter-on:var(--good)]" : "[--meter-on:var(--spark)]"}
                    />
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
