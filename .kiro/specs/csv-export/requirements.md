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
- One download button in FieldLedger (History page: movement history) and one in QuizRelay (Results page: quiz results by student code).
- Property-based and unit tests in `packages/carrysync-domain`.

Out of scope:
- XLSX/ODS, streaming, chunked or multi-file export, configurable dialect.
- Any change to the QR protocol, envelope, storage, or event schemas.
- New dependencies.

## Requirements

1. **RFC 4180 encoding.** `toCsv` returns UTF-8 CSV text: fields containing a comma, double quote,
   CR or LF are quoted; embedded quotes are doubled. Lines are separated by CRLF. `null`/`undefined`
   cells are rejected at the type boundary (rows are `(string | number)[][]`).

2. **UTF-8 BOM.** The function's returned string is prefixed with U+FEFF so that Excel decodes the
   file as UTF-8 (required for Bangla text). The apps create the download with
   `new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" })` or the equivalent — exactly one BOM
   in the final file.

3. **Formula-injection neutralisation.** Text cells whose trimmed value starts with `=`, `+`, `-`
   or `@` are prefixed with `'` (apostrophe) per the OWASP CSV-injection guidance. Numbers are never
   prefixed and are emitted as their `String(n)` form. Header strings are subject to the same rule.

4. **Pure and offline.** `toCsv` has no side effects, no I/O, no dependency, and works fully offline.
   The download is a client-side `Blob` + `URL.createObjectURL` download; no network call.

5. **App integration.** FieldLedger's History page gains a "Download CSV" button that exports the
   visible (filtered) movement history; QuizRelay's Results page gains one that exports the selected
   quiz's submissions as one row per student code. Both apps already use real SDK adapters; no
   service changes are needed to produce the rows.

6. **Round-trip property test.** A fast-check property generates arbitrary `(string | number)`
   matrices, runs them through `toCsv`, then parses the CSV back (RFC 4180-aware parser, BOM
   stripped, neutralising prefix allowed: `'` followed by one of `= + - @`). The parsed cells must
   equal the original cells modulo that prefix. Additional unit tests cover: quoting, CRLF, BOM,
   Bangla round-trip, formula neutralisation, number pass-through, and header row correctness.

## Non-goals / constraints

- No new npm dependencies (pinned root lockfile unchanged apart from what already exists).
- No changes to `@carrysync/core`, the QR protocol, or storage.
- Both apps' UI may be edited **only** for this feature (one button each).
- Excel must open the exported file with correct Bangla rendering and no formula execution.
