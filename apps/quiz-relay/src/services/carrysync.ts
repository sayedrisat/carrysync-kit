import { openQuizRelay } from "@carrysync/domain/indexeddb";

type Runtime = ReturnType<typeof openQuizRelay>;
export type QuizRelayService = Awaited<Runtime>["service"];

// One persistent runtime per page, even when React StrictMode runs effects twice.
let runtime: Runtime | undefined;

export function getQuizRelay(): Runtime {
  runtime ??= openQuizRelay().catch((error: unknown) => {
    // Let a later attempt open the databases again instead of caching the failure.
    runtime = undefined;
    throw error;
  });

  return runtime;
}
