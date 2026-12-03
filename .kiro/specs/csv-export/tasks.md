# Tasks: CSV Export

- [ ] **1** Implement `toCsv(headers, rows)` in `packages/carrysync-domain/src/csv.ts` (RFC 4180
  quoting, CRLF, UTF-8 BOM, formula neutralisation for `= + - @`, numbers stay numeric,
  length-mismatch validation) and export it from `src/index.ts`.
  - Verification: unit tests below green; `npm run check` passes.

- [ ] **2** Add `packages/carrysync-domain/tests/csv.test.ts`: unit cases (quoting, quote-doubling,
  CRLF, BOM, Bangla round-trip, formula neutralisation incl. headers, number pass-through,
  NaN/Infinity and length-mismatch rejection) plus the fast-check round-trip property with the
  `'`-prefix allowance.
  - Verification: `vitest --run` for the domain package passes; counterexamples preserved on failure.

- [ ] **3** FieldLedger: add a "Download CSV" button on the History page (visible with the current
  search/origin filter) and a small `download` helper in app-local code; export the displayed
  movements via `toCsv`.
  - Verification: `npm run check` passes; manual click downloads a CSV that opens in a spreadsheet
    with correct Bangla and neutralised cells.

- [ ] **4** QuizRelay: add a "Download CSV" button on the Results page (selected quiz) and the same
  app-local `download` helper; export one row per student code via `toCsv`.
  - Verification: same as task 3, for submissions keyed by student code.

- [ ] **5** Run the full gate and document.
  - Files: `docs/` (public behaviour note if the export lands in public docs), `README.md` if
    the export button is user-visible.
  - Verification: `npm run check` green end-to-end; no lockfile dependency additions; manual
    spreadsheet-open result recorded honestly (no fabricated device/Excel claims beyond what was run).
