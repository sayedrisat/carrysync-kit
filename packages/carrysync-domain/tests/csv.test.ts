import { describe, expect, it } from 'vitest';
import fc from 'fast-check';

import { DomainError } from '../src/errors.js';
import { toCsv } from '../src/index.js';

/**
 * RFC 4180 test parser.
 * - Strips exactly one leading U+FEFF BOM.
 * - Splits records on CRLF that appears outside quoted fields.
 * - Keeps empty records (a record whose only field is the empty string).
 * - Doubled quotes inside quoted fields collapse to one quote.
 * - NEVER strips a leading "'" — expected values are computed from the generator.
 */
function parseCsv(text: string): string[][] {
  const source = text.startsWith('\uFEFF') ? text.slice(1) : text;
  const records: string[][] = [];
  let record: string[] = [];
  let field = '';
  let inQuotes = false;
  let i = 0;

  while (i < source.length) {
    const ch = source[i];
    if (inQuotes) {
      if (ch === '"') {
        if (source[i + 1] === '"') {
          field += '"';
          i += 2;
        } else {
          inQuotes = false;
          i += 1;
        }
      } else {
        field += ch;
        i += 1;
      }
    } else if (ch === '"') {
      inQuotes = true;
      i += 1;
    } else if (ch === ',') {
      record.push(field);
      field = '';
      i += 1;
    } else if (ch === '\r' && source[i + 1] === '\n') {
      record.push(field);
      records.push(record);
      record = [];
      field = '';
      i += 2;
    } else {
      // Any other character outside quotes is content. Lone CR/LF cannot occur
      // in toCsv output; tolerate it rather than drop data.
      field += ch;
      i += 1;
    }
  }

  // Every toCsv record is CRLF-terminated, so there is no unterminated tail.
  // Guard anyway: leftover content or a pending field forms a final record.
  if (field !== '' || record.length > 0) {
    record.push(field);
    records.push(record);
  }

  return records;
}

const DANGEROUS = ['=', '+', '-', '@'] as const;
const BANGLA = ['বাংলা', 'টেক্সট', 'ঢাকা', '১২৩', 'সিলেট'] as const;

/** Mirrors the neutralisation rule: text whose trimStart starts with = + - @ gets one "'" prepended. */
function expectedText(cell: string): string {
  const trimmed = cell.trimStart();
  const first = trimmed[0];
  return first !== undefined && (DANGEROUS as readonly string[]).includes(first) ? `'${cell}` : cell;
}

function expectedCell(cell: string | number): string {
  return typeof cell === 'number' ? String(cell) : expectedText(cell);
}

const specialStringArb = fc
  .array(
    fc.constantFrom(
      ',', '"', '\r', '\n', '=', '+', '-', '@', "'", ' ', '\t', 'a', 'B', '9', 'é', '\uFEFF',
      ...BANGLA,
    ),
    { maxLength: 24 },
  )
  .map((chars) => chars.join(''));

const textArb = fc.oneof(
  fc.string({ unit: 'binary', maxLength: 24 }),
  specialStringArb,
  fc.constantFrom(...BANGLA),
);

const numberArb = fc.oneof(
  fc.double({ noNaN: true, noDefaultInfinity: true }),
  fc.integer(),
  fc.integer({ min: 0, max: 100 }),
);

const cellArb = fc.oneof(textArb, numberArb);

describe('toCsv round trip (property, fixed seed, 300 runs)', () => {
  const tableArb = fc
    .tuple(
      fc.array(textArb, { minLength: 1, maxLength: 4 }),
      fc.array(fc.array(cellArb, { minLength: 1, maxLength: 4 }), { maxLength: 8 }),
    )
    .filter(([headers, rows]) => rows.every((row) => row.length === headers.length))
    .map(([headers, rows]) => {
      const width = headers.length;
      return { headers, rows: rows.map((row) => row.slice(0, width)) };
    });

  it(
    'parsing the CSV returns the original cells, allowing for the neutralising prefix',
    () => {
      fc.assert(
        fc.property(tableArb, ({ headers, rows }) => {
          const csv = toCsv(headers, rows);

          // Exactly one leading BOM; every record CRLF-terminated, last included.
          expect(csv.startsWith('\uFEFF')).toBe(true);
          expect(csv.endsWith('\r\n')).toBe(true);

          const expected = [headers.map(expectedText), ...rows.map((row) => row.map(expectedCell))];
          const parsed = parseCsv(csv);
          expect(parsed).toEqual(expected);
        }),
        { numRuns: 300, seed: 20261203 },
      );
    },
    60_000,
  );
});

describe('toCsv encoding rules', () => {
  it('quotes fields containing commas, quotes, CR or LF and doubles embedded quotes', () => {
    const csv = toCsv(['plain', 'b,c', 'say "hi"', 'line\r\nbreak'], []);
    expect(csv).toBe(
      '\uFEFFplain,"b,c","say ""hi""","line\r\nbreak"\r\n',
    );
    expect(parseCsv(csv)).toEqual([['plain', 'b,c', 'say "hi"', 'line\r\nbreak']]);
  });

  it('quotes only on RFC 4180 content, never because of a leading prefix', () => {
    const csv = toCsv(['=x', '+y'], [['-z', '@w']]);
    expect(csv).toBe("\uFEFF'=x,'+y\r\n'-z,'@w\r\n");
    // A text cell that does not start with a dangerous prefix is left unquoted and un-prefixed.
    expect(toCsv(['h'], [['plain']])).toBe('\uFEFFh\r\nplain\r\n');
  });

  it('terminates every record, including the last, with CRLF', () => {
    expect(toCsv(['h'], [])).toBe('\uFEFFh\r\n');
    const two = toCsv(['h1', 'h2'], [['a', 'b'], ['c', 'd']]);
    expect(two.endsWith('\r\n')).toBe(true);
    expect(two.match(/\r\n/g)?.length).toBe(3);
  });

  it('emits exactly one leading U+FEFF BOM', () => {
    const csv = toCsv(['h'], [['v']]);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv.indexOf('\uFEFF', 1)).toBe(-1);
  });

  it('round trips Bangla text', () => {
    const csv = toCsv(['পণ্য', 'টীকা'], [['চাল', 'বাংলা টেক্সট']]);
    expect(parseCsv(csv)).toEqual([['পণ্য', 'টীকা'], ['চাল', 'বাংলা টেক্সট']]);
  });

  it('neutralises formula-leading text cells but never numbers', () => {
    const csv = toCsv(['=SUM(A1)'], [['+5'], [-3], ['@cmd'], [5], [1.5]]);
    expect(parseCsv(csv)).toEqual([
      ["'=SUM(A1)"],
      ["'+5"],
      ['-3'],
      ["'@cmd"],
      ['5'],
      ['1.5'],
    ]);
  });

  it('neutralises headers too', () => {
    const csv = toCsv(['=cmd', '@x'], []);
    expect(parseCsv(csv)).toEqual([["'=cmd", "'@x"]]);
  });

  it('keeps an empty single-field record distinct (empty records preserved by the parser)', () => {
    const csv = toCsv(['h'], [['']]);
    expect(parseCsv(csv)).toEqual([['h'], ['']]);
  });
});

describe('toCsv validation', () => {
  it('rejects empty headers with INVALID_INPUT/headers', () => {
    expect(() => toCsv([], [])).toThrow(
      expect.objectContaining({ code: 'INVALID_INPUT', details: { field: 'headers' } }),
    );
    expect(() => toCsv([], [])).toThrow(DomainError);
  });

  it('rejects a row whose length differs from headers with INVALID_INPUT/rows', () => {
    expect(() => toCsv(['a', 'b'], [['c']])).toThrow(
      expect.objectContaining({ code: 'INVALID_INPUT', details: { field: 'rows' } }),
    );
  });

  it('rejects non-finite numbers with INVALID_INPUT/rows', () => {
    for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(() => toCsv(['a'], [[bad]])).toThrow(
        expect.objectContaining({ code: 'INVALID_INPUT', details: { field: 'rows' } }),
      );
    }
  });
});
