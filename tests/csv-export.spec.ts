// CSV export buttons: real app UI on the assembled pages build, downloads read back from disk.
// Every interaction happens inside a 320 px wide screen, and no page scrolls sideways.
import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { serializeEvents, type SyncEvent } from '@carrysync/core';

const base = new URL(process.env.CARRYSYNC_TEST_URL || 'http://127.0.0.1:5178/carrysync-kit/');
if (!base.pathname.endsWith('/')) base.pathname += '/';
const fieldUrl = new URL('field-ledger/', base).href;
const quizUrl = new URL('quiz-relay/', base).href;

const movement = (index: number, productId: string, quantityDelta: number): SyncEvent => ({
  app: 'field-ledger', type: 'stock.moved',
  id: `90000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
  deviceId: '10000000-0000-4000-8000-000000000001', // another phone, so origin is "By QR"
  createdAt: `2026-12-0${index}T09:0${index}:00.000Z`,
  data: { productId, quantityDelta },
});

const riceIn = movement(1, 'চাল ধবলা', 5);   // Bangla: the BOM must make Excel read it
const riceOut = movement(2, 'চাল ধবলা', -2);
const sugarIn = movement(3, 'চিনি', 7);

async function expectNoSidewaysScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

async function openFieldLedger(page: Page) {
  await page.goto(fieldUrl);
  await expect(page.getByText('Offline ready', { exact: true })).toBeVisible({ timeout: 40000 });
}

async function clickDownloadButton(page: Page): Promise<string> {
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download CSV', exact: true }).click(),
  ]);
  const path = await download.path();
  if (!path) throw new Error('The download produced no file.');
  return readFile(path, 'utf8');
}

test('FieldLedger exports the filtered movement history as RFC 4180 CSV with BOM', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 320, height: 640 } });
  try {
    const page = await context.newPage();
    await openFieldLedger(page);

    // Seed three movements from another phone through the paste-import path.
    await page.locator('nav:visible').getByRole('button', { name: 'QR Sync', exact: true }).click();
    // At 320 px send/receive are one pane at a time; the scanner lives under Receive.
    await page.getByRole('group', { name: 'Send or receive' }).getByRole('button', { name: 'Receive', exact: true }).click();
    // The paste box also starts closed at phone widths (it auto-opens only on desktop).
    await page.getByText('No camera? Paste the code as text').click();
    const input = page.getByRole('textbox', { name: 'Scanner text', exact: true });
    await expect(input).toBeVisible();
    await input.fill(serializeEvents('field-ledger', [riceIn, riceOut, sugarIn]));
    await page.getByRole('button', { name: 'Review', exact: true }).click();
    await page.getByRole('button', { name: 'Confirm import', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Import complete. 3 movement(s) added.' })).toBeVisible();

    await page.locator('nav:visible').getByRole('button', { name: 'History', exact: true }).click();
    await expect(page.getByRole('listitem').filter({ hasText: 'চিনি' })).toBeVisible();
    await expectNoSidewaysScroll(page);
    await expect(page.getByRole('button', { name: 'Download CSV', exact: true })).toBeVisible();

    const csv = await clickDownloadButton(page);
    await expectNoSidewaysScroll(page);

    // Exactly one BOM, every record CRLF-terminated (header + 3 rows).
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv.slice(1).indexOf('\uFEFF')).toBe(-1);
    expect(csv.endsWith('\r\n')).toBe(true);
    const lines = csv.slice(1).split('\r\n').slice(0, -1);
    expect(lines).toHaveLength(4);
    expect(lines[0]).toBe('Product,Change,Balance after,Date,Source,Record ID');

    // Display order: newest first, signed delta and balance after, local date, origin.
    expect(lines[1]).toMatch(/^চিনি,7,7,\d{4}-\d{2}-\d{2} \d{2}:\d{2},By QR,90000000-0000-4000-8000-000000000003$/);
    expect(lines[2]).toMatch(/^চাল ধবলা,-2,3,\d{4}-\d{2}-\d{2} \d{2}:\d{2},By QR,90000000-0000-4000-8000-000000000002$/);
    expect(lines[3]).toMatch(/^চাল ধবলা,5,5,\d{4}-\d{2}-\d{2} \d{2}:\d{2},By QR,90000000-0000-4000-8000-000000000001$/);

    // The export follows the on-screen filter: only the searched product is downloaded.
    await page.getByRole('textbox', { name: 'Search history by product' }).fill('চিনি');
    await expect(page.getByRole('listitem').filter({ hasText: 'চাল' })).toHaveCount(0);
    const filtered = await clickDownloadButton(page);
    const filteredLines = filtered.slice(1).split('\r\n').slice(0, -1);
    expect(filteredLines).toHaveLength(2);
    expect(filteredLines[1]).toMatch(/^চিনি,7,7,/);
  } finally {
    await context.close();
  }
});

test('QuizRelay exports one CSV row per counted student, by student code', async ({ browser }) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  const teacherContext = await browser.newContext({ viewport: { width: 320, height: 640 } });
  const studentContext = await browser.newContext({ viewport: { width: 320, height: 640 } });
  try {
    const teacher = await teacherContext.newPage();
    teacher.on('pageerror', (error) => errors.push(error.message));
    await teacher.goto(quizUrl);
    await expect(teacher.getByText('Offline ready', { exact: true })).toBeVisible({ timeout: 40000 });
    await expectNoSidewaysScroll(teacher);

    const navigate = (page: Page, name: string) =>
      page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name, exact: true }).click();

    // Teacher publishes a two-question quiz.
    const quizTitle = 'CSV export check';
    await navigate(teacher, 'Create a quiz');
    await teacher.getByLabel('Quiz title').fill(quizTitle);
    await teacher.getByRole('button', { name: 'Add another question' }).click();
    const questions = [
      { prompt: 'Which planet is largest?', options: ['Mars', 'Jupiter'] },
      { prompt: 'Water boils at sea level at', options: ['100 °C', '50 °C'] },
    ];
    for (const [index, question] of questions.entries()) {
      await teacher.locator(`#question-${index}`).fill(question.prompt);
      for (const [option, label] of question.options.entries()) {
        await teacher.getByRole('textbox', { name: `Option ${option + 1}`, exact: true }).nth(index).fill(label);
      }
    }
    // Each question starts with option 1 marked correct; switch question 1 to Jupiter.
    await teacher.getByRole('button', { name: 'Mark as correct answer', exact: true }).first().click();
    await teacher.getByRole('button', { name: 'Publish quiz' }).click();
    await expect(teacher.getByRole('heading', { name: quizTitle, exact: true })).toBeVisible();

    await teacher.getByRole('button', { name: 'QR Code', exact: true }).click();
    const dialog = teacher.getByRole('dialog', { name: 'Share quiz' });
    const quizPayload = await dialog.getByLabel('QR payload').inputValue();
    await teacher.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();

    // Student receives the quiz by pasted text, answers Q1 correctly and Q2 wrongly.
    const student = await studentContext.newPage();
    student.on('pageerror', (error) => errors.push(error.message));
    await student.goto(quizUrl);
    await expect(student.getByText('Offline ready', { exact: true })).toBeVisible({ timeout: 40000 });
    const pasteImport = async (page: Page, payload: string) => {
      await navigate(page, 'Scan & import');
      await page.getByLabel('QR payload').fill(payload);
      await page.getByRole('button', { name: 'Review import', exact: true }).click();
      await page.getByRole('button', { name: 'Confirm import', exact: true }).click();
    };
    await pasteImport(student, quizPayload);

    await navigate(student, 'My quizzes');
    await student.getByRole('button', { name: 'Answer quiz', exact: true }).click();
    await expect(student.getByRole('heading', { name: 'Which planet is largest?' })).toBeVisible();
    await student.getByRole('button', { name: 'Jupiter', exact: true }).click();
    await student.getByRole('button', { name: 'Next question', exact: true }).click();
    await student.getByRole('button', { name: '50 °C', exact: true }).click();
    await student.getByRole('button', { name: 'Submit answers', exact: true }).click();
    await student.getByRole('dialog', { name: 'Submit your answers?' }).getByRole('button', { name: 'Yes, submit' }).click();
    await expect(student.getByText('Answers saved', { exact: true })).toBeVisible();

    await navigate(student, 'My quizzes');
    await student.getByRole('button', { name: 'View submission', exact: true }).click();
    const code = (await student.getByText('Your student code', { exact: true }).locator('..').locator('strong').textContent())!;
    expect(code).toMatch(/^[0-9A-F]{8}$/);
    await expectNoSidewaysScroll(student);
    await student.getByRole('button', { name: 'Share my answers', exact: true }).click();
    const answerDialog = student.getByRole('dialog', { name: 'Share my answers' });
    const answerPayload = await answerDialog.getByLabel('QR payload').inputValue();
    await student.keyboard.press('Escape');
    await expect(answerDialog).not.toBeVisible();

    // Teacher grades the one counted submission and downloads it.
    await pasteImport(teacher, answerPayload);
    await navigate(teacher, 'Results');
    await expect(teacher.getByText('Students graded').locator('..')).toContainText('1');
    await expect(teacher.getByRole('button', { name: 'Download CSV', exact: true })).toBeVisible();
    await expectNoSidewaysScroll(teacher);

    const csv = await clickDownloadButton(teacher);
    await expectNoSidewaysScroll(teacher);

    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv.slice(1).indexOf('\uFEFF')).toBe(-1);
    expect(csv.endsWith('\r\n')).toBe(true);
    const lines = csv.slice(1).split('\r\n').slice(0, -1);
    expect(lines).toHaveLength(2);
    expect(lines[0]).toBe('Student,Score,Total,Percent,Submitted at,Q1,Q2');
    expect(lines[1]).toMatch(new RegExp(`^Student ${code},1,2,50,\\d{4}-\\d{2}-\\d{2} \\d{2}:\\d{2},Correct,Wrong$`));

    expect(errors).toEqual([]);
  } finally {
    await Promise.all([teacherContext.close(), studentContext.close()]);
  }
});
