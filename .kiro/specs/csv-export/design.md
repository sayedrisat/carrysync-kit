# Design: CSV Export

## Placement

`packages/carrysync-domain/src/csv.ts`, re-exported from `src/index.ts` alongside the existing pure
helpers. It is a pure string transform with no dependency, matching the domain package's role
(shared, storage-free logic for both apps).

## API (proposed — mark as such in docs until shipped)

```ts
/** Prefix added to text cells that would otherwise be interpreted as a formula by Excel/Sheets. */
export const CSV_NEUTRALISING_PREFIX = "'";

export interface CsvCell { /* not used: see signature below */ }

/**
 * Encode a table as RFC 4180 CSV text (CRLF line endings, UTF-8 BOM, formula-neutralised).
 * headers.length must equal every row's length, otherwise a DomainError (INVALID_EVENT-style
 * validation, reuse existing DomainError with code 'invalid_input') is thrown.
 */
export function toCsv(headers: string[], rows: (string | number)[][]): string;
```

Validation is by construction: the parameter types only admit `string | number` cells; runtime
checks guard header/row length mismatch and non-finite numbers (`NaN`/`Infinity` rejected as
non-representable).

## Cell encoding rules

1. `number` cells: `Number.isFinite` required; emit `String(n)`. No quoting needed (may still be
   quoted, but simplest is unquoted).
2. `string` cells: let `v = value` (not trimmed for output — only the injection check trims).
   - If `v.trimStart()` starts with `=`, `+`, `-` or `@`, prepend `'`.
   - Quote if the (possibly prefixed) result contains `,`, `"`, `\r`, `\n`, or starts with the
     neutralising prefix; double embedded quotes.
3. BOM: the function returns `"\uFEFF" + body`. Alternatively the BOM is added by the caller —
   decision: **BOM is part of the returned string** so no caller can forget it (single source of
   truth; the property test strips it).

## Downloader

A tiny app-local helper (in each app's `src/lib`/`src/services`, not the domain package, since it
touches the DOM): builds the Blob with `type: "text/csv;charset=utf-8"`, `URL.createObjectURL`,
programmatic `<a download>` click, revoke after a tick. Filename:
`fieldledger-history-YYYYMMDD.csv` / `quiz-results-<quizId>-YYYYMMDD.csv`.

## Row shapes

- FieldLedger History: headers `Product, Type, Quantity, Date, Origin, Event ID`; one row per
  movement currently visible (respects search/origin filter, same order as the list).
- QuizRelay Results: headers `Student code, Score, Correct, Total, Submitted at` plus one
  per-question column (`Q1..Qn` correct/incorrect); one row per submission, keyed by student code.
  Exact column list is an implementation detail owned by the app; only "by student code" is fixed.

## Test design

- `packages/carrysync-domain/tests/csv.test.ts`:
  - fast-check property: `fc.array(fc.string(), ...) × fc.array(fc.array(fc.oneof(fc.string(), fc.double())))`
    → `toCsv` → parse back with an RFC 4180 test parser (BOM stripped, `'`-prefix stripped only when
    the original cell was a string starting with `= + - @` after trim) → cells equal originals.
  - Units: `a,b` quoting, embedded quote doubling, CRLF separator, BOM present, Bangla round-trip
    (`"বাংলা টেক্সট"`), `=SUM(A1)` → `'=SUM(A1)`, `+5` → `'+5`, `-3` → `'-3`, `@cmd` → `'@cmd`,
    number `5` stays `5` (unprefixed), `1.5` stays `1.5`, header formula neutralised, length
    mismatch throws.

## Risks

- Excel may still interpret a leading `'` as text-marker: acceptable; it renders as a text cell
  (this is the OWASP-recommended mitigation).
- Bangla correctness is checked by round-trip plus a literal BOM assertion; real Excel opening is
  manual verification, documented honestly.
