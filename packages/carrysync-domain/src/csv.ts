import { DomainError } from './errors.js';

/** Text cells whose trimmed value starts with one of these are neutralised against formula injection. */
const DANGEROUS_PREFIXES = new Set(['=', '+', '-', '@']);

/** True when a text cell must get a single "'" prepended (OWASP CSV-injection guidance). */
function needsNeutralising(value: string): boolean {
  const first = value.trimStart()[0];
  return first !== undefined && DANGEROUS_PREFIXES.has(first);
}

/** RFC 4180 quoting: quote only when the content requires it; double embedded quotes. */
function quoteIfNeeded(value: string): string {
  return /["\r\n,]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

function encodeHeaderCell(cell: string): string {
  if (typeof cell !== 'string') throw new DomainError('INVALID_INPUT', { field: 'headers' });
  return quoteIfNeeded(needsNeutralising(cell) ? `'${cell}` : cell);
}

function encodeRowCell(cell: string | number): string {
  if (typeof cell === 'number') {
    if (!Number.isFinite(cell)) throw new DomainError('INVALID_INPUT', { field: 'rows' });
    return String(cell);
  }
  if (typeof cell !== 'string') throw new DomainError('INVALID_INPUT', { field: 'rows' });
  return quoteIfNeeded(needsNeutralising(cell) ? `'${cell}` : cell);
}

/**
 * Encodes a table as RFC 4180 CSV.
 *
 * - The returned string starts with exactly one U+FEFF (UTF-8 BOM) so Excel decodes Bangla
 *   correctly; callers pass it to a Blob unchanged and never add a second BOM.
 * - Every record, including the last, is terminated with CRLF.
 * - Fields are quoted only when they contain a comma, double quote, CR or LF; embedded
 *   quotes are doubled. Text cells (headers included) whose trimmed value starts with
 *   `=`, `+`, `-` or `@` get a single `'` prepended; numbers are emitted as `String(n)`
 *   and are never prefixed.
 *
 * Throws `DomainError('INVALID_INPUT', { field })` with field `'headers'` for empty or
 * non-string headers, and field `'rows'` for a row whose length differs from `headers`
 * or a non-finite number.
 */
export function toCsv(headers: string[], rows: (string | number)[][]): string {
  if (!Array.isArray(headers) || headers.length === 0) {
    throw new DomainError('INVALID_INPUT', { field: 'headers' });
  }
  const width = headers.length;
  const lines: string[] = [headers.map(encodeHeaderCell).join(',')];

  if (!Array.isArray(rows)) throw new DomainError('INVALID_INPUT', { field: 'rows' });
  for (const row of rows) {
    if (!Array.isArray(row) || row.length !== width) {
      throw new DomainError('INVALID_INPUT', { field: 'rows' });
    }
    lines.push(row.map(encodeRowCell).join(','));
  }

  return `\uFEFF${lines.join('\r\n')}\r\n`;
}
