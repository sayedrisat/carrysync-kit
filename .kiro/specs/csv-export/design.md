# Design: CSV Export

## Placement

`packages/carrysync-domain/src/csv.ts`, re-exported from `src/index.ts` alongside the existing pure
helpers. It is a pure string transform with no dependency, matching the domain package's role
(shared, storage-free logic for both apps).

## API

```ts
/** Single leading U+FEFF (UTF-8 BOM) — callers must not add another. */
// (implicit in return value, no constant needed)

/**
 * Encode a table as RFC 4180 CSV.
 * - Exactly one leading U+FEFF.
 * - Every record, including the last, ends with CRLF.
 * - Text cells whose trimmed value starts with = + - @ get one "'" prepended (headers included).
 * - Numbers are emitted as String(n); non-finite numbers are invalid.
 * Throws DomainError('INVALID_INPUT', { field: 'headers' | 'rows' }) for empty headers,
 * row-length mismatch, or non-finite numbers.
 */
export function toCsv(headers: string[], rows: (string | number)[][]): string;
```

No `CsvCell` interface — the plain union type suffices. No proposed-API marker once shipped: the
export is added to `docs/api-contract.md` (task 5).

## Cell encoding rules

1. `number` cells: require `Number.isFinite`; emit `String(n)` unquoted.
2. `string` cells: if `v.trimStart()` starts with `=`, `+`, `-` or `@`, prepend `'` exactly once.
   Quote only if the result contains `,`, `"`, `\r` or `\n`; double embedded quotes. There is no
   quoting rule based on the leading prefix.
3. BOM: exactly one leading `"\uFEFF"` in the returned string. The apps pass the string to the
   Blob unchanged — never `"..." + another BOM`.
4. Records: `record + "\r\n"` for every row, last included.

## Shared downloader

`apps/shared/download.ts` (new, shared by both apps, plain DOM, no dependency):
`downloadCsv(filename: string, csv: string)` → `new Blob([csv], { type: "text/csv;charset=utf-8" })`
(csv passed through unchanged, BOM already inside) → `URL.createObjectURL` → programmatic
`<a download>` click → `setTimeout(revoke, 30_000)` so long-lived downloads are not killed early.

Filenames: `fieldledger-history-YYYYMMDD.csv`, `quiz-results-<quizId>-YYYYMMDD.csv`.
Icon: a Download glyph added to `apps/shared/icon-art.ts` and `icons.tsx` in the existing
10×10 module style.

## Row shapes

- **QuizRelay** (Results page): rows from `results.counted` only — one row per student, matched
  students with an answer key. Columns: `Student, Score, Total, Percent, Submitted at, Q1..Qn`
  (each question cell `Correct` or `Wrong`). Student cell: `"Student " + studentCode(participantId)` — a bare
  `00123456` would be number-coerced by Excel. Reuse the existing helper
  `apps/quiz-relay/src/lib/student-code.ts` (the same code students see and the teacher sees in
  `SubmissionTable`), so the export matches the on-screen results.
- **FieldLedger** (History page): the filtered movement list in display order, shared between the
  screen render and the export (one `filtered` value feeds both, so the button always matches what
  is on screen). Columns: `Product, Change, Balance after, Date, Source, Record ID`. Change is the
  signed number `movement.delta`; Source is `This phone` or `By QR` (matching the existing
  `origin` filter labels); Balance after is the movement's post-change balance.
- Dates in both files: local time `YYYY-MM-DD HH:mm`.
- Button placement: History page header row (next to the search/filter block); Results page next
  to the quiz selector / scan button. Hidden (`disabled`+hidden or not rendered) when the export
  list is empty.

## Test design

`packages/carrysync-domain/tests/csv.test.ts`:

- **Property (fixed seed, ≥300 runs):** `headers` non-empty (min length 1); row length forced to
  `headers.length` (`fc.constant` of the header length drives `fc.array(..., { minLength, maxLength })`).
  Strings: `fc.oneof(fc.string({ unit: 'binary' }), customString)` where `customString` builds from
  the characters `, " \r \n = + - @ ' ` space and Bangla samples; numbers:
  `fc.oneof(fc.double({ noNaN: true, noDefaultInfinity: true }), fc.integer())`.
  Expected cell: `String(n)` for numbers; the original text, with `'` added only when the
  **original** cell needed neutralising (trim-start starts with `= + - @`). The test parser is
  RFC 4180-aware, strips exactly one leading BOM, **keeps empty records**, and never strips a `'`
  by guessing — the expected value is computed from the generator, not the output.
- **Units:** `a,b` quoting; quote-doubling `say "hi"`; CRLF after every record incl. last; single
  BOM; Bangla round-trip (`"বাংলা টেক্সট"`); `=SUM(A1)` → `'=SUM(A1)`, `+5`, `-3`, `@cmd`; header
  `=x` → `'=x`; number `5` → `5`, `1.5` → `1.5`; `NaN`/`Infinity` throws `INVALID_INPUT` with
  `field: 'rows'`; empty `headers` throws with `field: 'headers'`; row-length mismatch throws with
  `field: 'rows'`.

## App tests (Playwright, one per app)

- FieldLedger: seed history, click the History download button, read the downloaded file, assert
  BOM, header row, one data row per visible movement, `Student`-style safety n/a but `Change`
  column matches `delta`, CRLF endings.
- QuizRelay: seed a quiz with counted submissions, click the Results download button, read the
  file, assert `Student <code>` cells, `Q1..Qn` `Correct`/`Wrong`, one row per counted submission,
  BOM and CRLF.

## Risks

- Excel renders a leading `'` as a text marker — acceptable, OWASP-recommended.
- Bangla correctness is covered by round-trip plus BOM assertion; real Excel opening is manual
  verification, recorded honestly.
