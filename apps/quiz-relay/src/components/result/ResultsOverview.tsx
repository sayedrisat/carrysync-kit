import type { QuizResults } from "@carrysync/domain/quiz-relay";

import { NightModules, RollingNumber } from "../../../../shared/motion";

interface ResultsOverviewProps {
  results: QuizResults;
}

export default function ResultsOverview({ results }: ResultsOverviewProps) {
  const { summary, questionCount } = results;
  const graded = summary.countedCount > 0;

  return (
    <section className="night rounded-[26px] p-6 sm:p-8">
      <NightModules />

      <div>
        <p className="font-module text-[84px] font-semibold leading-[0.85] text-[var(--spark)] sm:text-[104px]">
          {graded ? <><RollingNumber value={summary.averagePercent} />%</> : "–"}
        </p>
        <p className="mt-3 font-display text-xl font-bold">Average score</p>
      </div>

      <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3">
        <Fact label="Students graded" value={String(summary.countedCount)} />
        {graded && <Fact label="Highest" value={`${summary.highestScore}/${questionCount}`} />}
        {graded && <Fact label="Lowest" value={`${summary.lowestScore}/${questionCount}`} />}
      </dl>
    </section>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm opacity-80">{label}</dt>
      <dd className="mt-0.5 font-module text-3xl font-semibold leading-none">{value}</dd>
    </div>
  );
}
