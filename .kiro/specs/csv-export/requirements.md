# Requirements: CSV Export

## Context

Both apps keep data locally and sync by QR. Teachers and storekeepers need to move records into
spreadsheets (Excel, Google Sheets) for reporting. Today there is no export path. This spec adds
one pure, dependency-free CSV helper in `@carrysync/domain` plus a single download button in each
app. It touches no protocol, storage, or sync logic.

Steering files reviewed: `product.md`, `scope.md`, `security.md`, `structure.md`, `tech.md`, `testing.md`.
Code reviewed: `packages/carrysync-domain/src/index.ts`,
`apps/field-ledger/src/components/features/history/HistoryPage.tsx`,
`apps/quiz-relay/src/components/result/ResultsPage.tsx`.

## Scope

In scope:
- `toCsv(headers: string[], rows: (string | number)[][]) : string` in `packages/carrysync-domain/src/csv.ts`, exported from `src/index.ts`.
- One download button in FieldLedger (History page: filtered movement history) and one in QuizRelay (Results page: one row per student).
- One shared download helper `apps/shared/download.ts` used by both apps, plus a Download icon in `apps/shared/icon-art.ts` and `icons.tsx` (existing 10×10 module style).
- Property-based and unit tests in `packages/carrysync-domain`; one Playwright test per app button.

Out of scope:
- XLSX/ODS, streaming, chunked or multi-file export, configurable dialect.
- Any change to the QR protocol, envelope, storage, or event schemas.
- New dependencies.
- Root `README.md` edits (changed on another branch).

## Requirements

1. **RFC 4180 encoding and record rules.** Fields containing a comma, double quote, CR or LF are
   quoted; embedded quotes are doubled. Every record, **including the last**, is terminated with
   CRLF. `headers` must be non-empty. Rows are `(string | number)[][]`; `null`/`undefined` cells are
   rejected by the type boundary.

2. **UTF-8 BOM — exactly one.** `toCsv` returns exactly one leading U+FEFF. The apps pass the
   returned string to the `Blob` **unchanged** (`type: "text/csv;charset=utf-8"`) and never add
   another BOM, so the final file contains precisely one BOM.

3. **Formula-injection neutralisation.** Text cells (including header strings) whose trimmed value
   starts with `=`, `+`, `-` or `@` get a single `'` prepended. Numbers are never prefixed and are
   emitted as `String(n)`. Quoting follows only the RFC 4180 content rule (contains `,`, `"`, CR,
   LF) — no "starts with prefix" quoting rule.

4. **Errors.** Empty headers, a row whose length differs from `headers.length`, or a non-finite
   number throw `DomainError('INVALID_INPUT', { field })` with `field: 'headers'` or `field: 'rows'`.
   The function is otherwise pure: no side effects, no I/O, no dependency, fully offline.

5. **App integration.** FieldLedger's History page exports the **filtered** movement list in
   display order (the screen and the export share one filtered list), with columns
   `Product, Change, Balance after, Date, Source, Record ID` (Change is the signed
   `movement.delta`). QuizRelay's Results page exports `results.counted` only — one row per
   student — with columns `Student, Score, Total, Percent, Submitted at, Q1..Qn` (each question
   cell `Correct` or `Wrong`); the student label is written as `"Student " + studentCode(participantId)`
   so a bare code like `00123456` is not coerced to a number by Excel. Dates in both files are
   local time formatted `YYYY-MM-DD HH:mm`. The download button is hidden when there are no rows.
   Downloads go through the shared `apps/shared/download.ts` helper, which revokes the object URL
   after 30 seconds (not immediately). Both buttons use the new Download icon.

6. **Round-trip property test.** A fast-check property (fixed seed, ≥300 runs) generates
   non-empty `headers` and rows all of length `headers.length`, with strings drawn from
   `fc.string({ unit: 'binary' })` mixed with strings built from the characters `, " CR LF = + - @ '`
   space and Bangla, plus `fc.double({ noNaN: true, noDefaultInfinity: true })` and integers.
   `toCsv` output is parsed back by an RFC 4180 test parser (single BOM stripped; empty records
   preserved) and cells must equal the originals: `String(n)` for numbers, the original text with
   `'` added only when the **original** cell needed neutralising — the parser never strips `'` by
   guessing. Unit tests cover quoting, quote-doubling, CRLF on every record, BOM, Bangla
   round-trip, neutralisation (incl. headers), number pass-through, and every `INVALID_INPUT` case.

## Non-goals / constraints

- No new npm dependencies (pinned root lockfile unchanged).
- No changes to `@carrysync/core`, the QR protocol, or storage.
- Both apps' UI may be edited **only** for this feature (one button each, plus the shared helper/icon).
- Docs: `docs/api-contract.md` and `packages/carrysync-domain/README.md` only; root `README.md` is off-limits.
- Excel must open the exported file with correct Bangla rendering and no formula execution.
