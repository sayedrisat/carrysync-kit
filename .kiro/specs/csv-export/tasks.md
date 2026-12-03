# Tasks: CSV Export

- [x] **1** Implement `toCsv(headers, rows)` in `packages/carrysync-domain/src/csv.ts` (exactly one
  leading U+FEFF, CRLF after every record including the last, RFC 4180 quoting only on content,
  `'`-prefix for `= + - @`, numbers as `String(n)`, `DomainError('INVALID_INPUT', { field })` for
  empty headers / row-length mismatch / non-finite numbers) and export it from `src/index.ts`.
  - Verification: task-2 tests green; `npm run check` passes.

- [x] **2** Add `packages/carrysync-domain/tests/csv.test.ts`: unit cases (quoting, quote-doubling,
  CRLF incl. last record, single BOM, Bangla round-trip, neutralisation incl. headers, number
  pass-through, all `INVALID_INPUT` variants) plus the fast-check round-trip property — fixed seed,
  ≥300 runs, non-empty headers, uniform row length, `fc.string({ unit: 'binary' })` mixed with
  `, " CR LF = + - @ '`/space/Bangla strings and `fc.double({ noNaN: true, noDefaultInfinity: true })`
  + integers, expected cells computed from the generator (never stripping `'` by guessing), parser
  keeps empty records and strips one BOM.
  - Verification: `vitest --run` for the domain package passes; counterexamples preserved.

- [x] **3** FieldLedger: add `apps/shared/download.ts` (Blob passthrough — no extra BOM — object URL
  revoked after 30s), a Download icon in `apps/shared/icon-art.ts` and `icons.tsx` (10×10 module
  style), and a "Download CSV" button on the History page exporting the shared filtered movement
  list in display order with columns `Product, Change, Balance after, Date, Source, Record ID`
  (dates `YYYY-MM-DD HH:mm`, local time; button hidden when no rows). Add one Playwright test that
  clicks the button, reads the downloaded file and checks its contents (BOM, headers, rows,
  CRLF).
  - Verification: `npm run check` passes; the Playwright test green; manual spreadsheet open with
    correct Bangla and neutralised cells.

- [x] **4** QuizRelay: reuse `apps/shared/download.ts` and the Download icon; add a "Download CSV"
  button on the Results page exporting `results.counted` only, one row per student, columns
  `Student, Score, Total, Percent, Submitted at, Q1..Qn` (`Correct`/`Wrong`), student cell
  `"Student " + studentCode(participantId)`, dates `YYYY-MM-DD HH:mm`; button hidden when no rows. Add one
  Playwright test that clicks the button, reads the downloaded file and checks its contents
  (BOM, `Student <code>` cells, per-question cells, CRLF).
  - Verification: same gate as task 3.

- [ ] **5** Full gate and docs: update `docs/api-contract.md` and
  `packages/carrysync-domain/README.md` only (root `README.md` is being changed on another
  branch — do not edit).
  - Verification: `npm run check` green end-to-end; no lockfile dependency additions; both Playwright
    download tests green; manual spreadsheet-open result recorded honestly (no fabricated
    device/Excel claims beyond what was run).

> Task status note (2026-12-03): tasks 1–2 implemented and verified
> (`npx vitest run packages/carrysync-domain/tests/csv.test.ts` — 12/12 green incl. the 300-run
> seeded property; `npm run lint` and `npm run typecheck` clean). The property found no
> counterexample; two initial unit-test failures were wrong hand-written expectations
> (`+y`/`@w`/`@cmd` are dangerous prefixes and are correctly neutralised), fixed in the tests,
> not the code. No commit made.
>
> Review fix (same date): the original property generator drew row lengths independently and
> filtered, so 237/300 runs had zero data rows and none more than 3. Rebuilt with
> `fc.nat(3).map(w => w + 1).chain(...)` so the width (1–4) is chosen first and headers and
> all rows (0–8) share it. Seed (20261203) and 300 runs unchanged. Re-run: 12/12 green, no
> counterexample. Design.md and task 4 corrected to `"Student " + studentCode(participantId)`
> (helper: `apps/quiz-relay/src/lib/student-code.ts`), matching requirement 5.

> Task status update (2026-12-03, later): tasks 3–4 implemented, reviewed and tested —
> 168 unit/property tests and 48 browser tests pass, including
> `tests/csv-export.spec.ts` (2 Playwright tests on the assembled pages build at a 320 px
> viewport: FieldLedger filtered-history export, QuizRelay counted-submissions export).
> Shared pieces live in `apps/shared/download.ts` and the `Download` icon
> (`apps/shared/icon-art.ts` / `icons.tsx`). No commit made yet.
