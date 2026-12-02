import { useCallback, useEffect, useState } from "react";
import type { TeacherQuizSummary } from "@carrysync/domain/quiz-relay";

import { errorText } from "../lib/errors";
import { getQuizRelay, type QuizRelayService } from "../services/carrysync";

/** Opens the service once and keeps the quiz list current after every publish, answer or import. */
export function useQuizzes() {
  const [service, setService] = useState<QuizRelayService | null>(null);
  const [quizzes, setQuizzes] = useState<TeacherQuizSummary[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    let latest = 0;
    let unsubscribe = () => {};

    async function connect() {
      try {
        const { service: opened } = await getQuizRelay();
        if (!active) return;

        const refresh = async () => {
          const request = ++latest;

          try {
            const next = await opened.listQuizzes();
            // Ignore an older read that finishes after a newer one.
            if (!active || request !== latest) return;
            setQuizzes(next);
            setError(null);
          } catch (cause) {
            if (active && request === latest) setError(errorText(cause));
          }
        };

        unsubscribe = opened.onChange(() => void refresh());
        await refresh();
        if (active) setService(opened);
      } catch (cause) {
        if (active) setError(errorText(cause));
      }
    }

    void connect();

    return () => {
      active = false;
      unsubscribe();
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  return { service, quizzes, error, retry };
}
