// Claude Code: the complete QuizRelay classroom loop through the real UI of the production build,
// with networking disabled on every device after the first load. Synthetic camera video, not phones.
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import jsQR from 'jsqr';
import { PNG } from 'pngjs';
import { withCamera } from './helpers/camera-fixture.js';

const base = new URL(process.env.CARRYSYNC_TEST_URL || 'http://127.0.0.1:5178/carrysync-kit/');
if (!base.pathname.endsWith('/')) base.pathname += '/';
const url = new URL('quiz-relay/', base).href;
const quizTitle = 'Offline science check';

async function openOffline(page: Page, context: BrowserContext) {
  await page.goto(url);
  // The badge is what a person sees before switching off the network.
  await expect(page.getByText('Offline ready', { exact: true })).toBeVisible({ timeout: 40000 });
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'A quiz that needs no Wi-Fi' })).toBeVisible();
}

async function navigate(page: Page, name: string) {
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name, exact: true }).click();
}

async function expectNoSidewaysScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

/** Reads the QR from the rendered pixels, as another device would. */
async function readSharedQr(page: Page, dialogName: string) {
  const dialog = page.getByRole('dialog', { name: dialogName });
  const qr = dialog.getByAltText('CarrySync transfer QR');
  await expect(qr).toHaveCount(1);
  await qr.scrollIntoViewIfNeeded();
  // Finishes the reveal animation; the code underneath is complete from the start.
  const png = PNG.sync.read(await qr.screenshot({ animations: 'disabled' }));
  const decoded = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
  expect(decoded).not.toBeNull();
  expect(decoded!.data).toBe(await dialog.getByLabel('QR payload').inputValue());
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  return decoded!.data;
}

async function pasteImport(page: Page, payload: string) {
  await navigate(page, 'Scan & import');
  await page.getByLabel('QR payload').fill(payload);
  await page.getByRole('button', { name: 'Review import', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm import', exact: true }).click();
}

/** Answers both questions, shares the result and returns the QR text with the student's code. */
async function answerAndShare(page: Page, first: string, second: string) {
  await page.getByRole('button', { name: 'Answer quiz', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Which planet is largest?' })).toBeVisible();
  await page.getByRole('button', { name: first, exact: true }).click();
  await page.getByRole('button', { name: 'Next question', exact: true }).click();
  const submit = page.getByRole('button', { name: 'Submit answers', exact: true });
  await expect(submit).toBeDisabled();
  await page.getByRole('button', { name: second, exact: true }).click();
  await expectNoSidewaysScroll(page);
  await submit.click();
  await page.getByRole('dialog', { name: 'Submit your answers?' }).getByRole('button', { name: 'Yes, submit' }).click();
  await expect(page.getByText('Answers saved', { exact: true })).toBeVisible();

  // A saved answer survives a reload and cannot be replaced.
  await page.reload();
  await navigate(page, 'My quizzes');
  await expect(page.getByRole('button', { name: 'Answer quiz', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'View submission', exact: true }).click();
  const code = (await page.getByText('Your student code', { exact: true }).locator('..').locator('strong').textContent())!;
  expect(code).toMatch(/^[0-9A-F]{8}$/);
  await expectNoSidewaysScroll(page);
  await page.getByRole('button', { name: 'Share my answers', exact: true }).click();
  return { code, payload: await readSharedQr(page, 'Share my answers') };
}

test('teacher publishes, students answer, teacher grades: every step offline', async ({ browser }) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  const teacherContext = await browser.newContext({ deviceScaleFactor: 2 });
  const studentContext = await browser.newContext({ deviceScaleFactor: 2, viewport: { width: 375, height: 812 } });
  try {
    const teacher = await teacherContext.newPage();
    teacher.on('pageerror', (error) => errors.push(error.message));
    await openOffline(teacher, teacherContext);
    await navigate(teacher, 'Create a quiz');

    // Friendly, specific validation instead of an SDK message.
    await teacher.getByLabel('Quiz title').fill(quizTitle);
    await teacher.getByRole('button', { name: 'Publish quiz' }).click();
    await expect(teacher.getByRole('status')).toHaveText('Question 1: enter the question text.');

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
    const quizPayload = await readSharedQr(teacher, 'Share quiz');
    expect(quizPayload).not.toMatch(/correct|answerKey/i);

    // Student 1 receives the quiz with the camera and answers everything correctly.
    let first = { code: '', payload: '' };
    await withCamera(quizPayload, async (page, context) => {
      page.on('pageerror', (error) => errors.push(error.message));
      await openOffline(page, context);
      await navigate(page, 'Scan & import');
      await page.getByRole('button', { name: 'Start camera', exact: true }).click();
      await expect(page.getByRole('heading', { name: 'Import review', exact: true })).toBeVisible({ timeout: 20000 });
      await expect(page.getByText(`Quiz: ${quizTitle}`, { exact: true })).toBeVisible();
      // Scanning only reviews: nothing is stored and the camera is already off.
      expect(await page.evaluate(() => window.cameraTracks.length > 0 && window.cameraTracks.every((track) => track.readyState === 'ended'))).toBe(true);
      await navigate(page, 'My quizzes');
      await expect(page.getByText('No quizzes available')).toBeVisible();

      await navigate(page, 'Scan & import');
      await page.getByRole('button', { name: 'Start camera', exact: true }).click();
      await page.getByRole('button', { name: 'Confirm import', exact: true }).click({ timeout: 20000 });
      await page.getByRole('button', { name: 'Open my quizzes', exact: true }).click();
      first = await answerAndShare(page, 'Jupiter', '100 °C');

      // A student device has the quiz but can never grade it.
      await navigate(page, 'Results');
      await expect(page.getByRole('heading', { name: 'No published quizzes' })).toBeVisible();
    }, base.origin, 2); // 2x like a phone: jsQR needs whole pixels per module to read the shared QR.

    // Student 2 uses the pasted-text fallback on a phone-sized screen and gets one answer wrong.
    const student = await studentContext.newPage();
    student.on('pageerror', (error) => errors.push(error.message));
    await openOffline(student, studentContext);
    await expectNoSidewaysScroll(student);
    await pasteImport(student, quizPayload);
    await expectNoSidewaysScroll(student);
    await student.getByRole('button', { name: 'Open my quizzes', exact: true }).click();
    const second = await answerAndShare(student, 'Mars', '100 °C');
    expect(second.code).not.toBe(first.code);

    // The teacher collects both answer codes; importing one twice changes nothing.
    await pasteImport(teacher, first.payload);
    await pasteImport(teacher, first.payload);
    await expect(teacher.getByRole('status').filter({ hasText: '0 added, 1 duplicate(s)' })).toBeVisible();
    await pasteImport(teacher, second.payload);
    await teacher.getByRole('button', { name: 'View results', exact: true }).click();

    await expect(teacher.getByText('Students graded').locator('..')).toContainText('2');
    await expect(teacher.getByText('Average score').locator('..')).toContainText('75%');
    const rows = teacher.getByRole('table').getByRole('row');
    await expect(rows).toHaveCount(3);
    await expect(rows.nth(1)).toContainText(first.code);
    await expect(rows.nth(1)).toContainText('2/2 (100%)');
    await expect(rows.nth(2)).toContainText(second.code);
    await expect(rows.nth(2)).toContainText('1/2 (50%)');
    const planet = teacher.getByRole('listitem').filter({ hasText: '1. Which planet is largest?' });
    await expect(planet).toContainText('50% correct');
    await expect(planet).toContainText('Jupiter(correct answer)');

    // Results are derived from saved data, so they are still there after an offline reload.
    await teacher.reload();
    await teacher.getByRole('button', { name: 'Results', exact: true }).last().click();
    await expect(teacher.getByText('Average score').locator('..')).toContainText('75%');
    await teacher.setViewportSize({ width: 375, height: 812 });
    await expectNoSidewaysScroll(teacher);
    expect(errors).toEqual([]);
  } finally {
    await Promise.all([teacherContext.close(), studentContext.close()]);
  }
});
