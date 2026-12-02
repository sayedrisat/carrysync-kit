// Claude Code: production-artifact checks for the two apps as deployed on GitHub Pages
// (/carrysync-kit/field-ledger/ and /carrysync-kit/quiz-relay/ next to the camera harness).
// Local: the assembled dist/pages served on :5178. Live: CARRYSYNC_TEST_URL (playwright.live.config.ts).
import { expect, test, chromium, type BrowserContext, type Page } from '@playwright/test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { serializeEvents, type SyncEvent } from '@carrysync/core';
import { withCamera } from './helpers/camera-fixture.js';

const base = new URL(process.env.CARRYSYNC_TEST_URL || 'http://127.0.0.1:5178/carrysync-kit/');
if (!base.pathname.endsWith('/')) base.pathname += '/';
type App = 'field-ledger' | 'quiz-relay';
const appUrl = (app: App) => new URL(`${app}/`, base).href;
const apps: App[] = ['field-ledger', 'quiz-relay'];

/** Verified readiness only: activated worker of THIS app's scope with a complete cache. */
async function ready(page: Page, app: App) {
  await page.waitForFunction(() => document.documentElement.dataset.carrysyncOffline === 'ready', null, { timeout: 40000 });
  const controller = await page.evaluate(() => navigator.serviceWorker.controller && { state: navigator.serviceWorker.controller.state, url: navigator.serviceWorker.controller.scriptURL });
  expect(controller).toEqual({ state: 'activated', url: new URL('sw.js', appUrl(app)).href });
}

async function open(page: Page, app: App) {
  await page.goto(appUrl(app));
  // FieldLedger opens on its Overview dashboard; QuizRelay shows its app heading.
  await expect(page.getByRole('heading', { name: app === 'field-ledger' ? 'Overview' : 'QuizRelay', exact: true }).first()).toBeVisible();
}

const nav = (page: Page, name: 'Movements' | 'QR Sync') => page.locator('nav:visible').getByRole('button', { name, exact: true }).click();

/** Creates one record through the real UI and returns a locator that proves it is shown. */
async function createRecord(page: Page, app: App, label: string) {
  if (app === 'field-ledger') {
    await nav(page, 'Movements');
    await page.getByRole('button', { name: 'Record movement', exact: true }).click();
    const form = page.getByRole('dialog', { name: 'Record movement' });
    await form.getByLabel('Select product', { exact: true }).selectOption('__new_product__');
    await form.getByLabel('New product name', { exact: true }).fill(label);
    await form.getByLabel('Quantity', { exact: true }).fill('5');
    await form.getByRole('button', { name: 'Confirm stock IN', exact: true }).click();
    await expect(form).not.toBeVisible();
  } else {
    await page.getByRole('main').getByRole('button', { name: 'Create a quiz' }).click();
    await page.getByLabel('Quiz title').fill(label);
    await page.getByLabel('Question text').fill('2 + 2 = ?');
    await page.getByRole('textbox', { name: 'Option 1' }).fill('4');
    await page.getByRole('textbox', { name: 'Option 2' }).fill('5');
    await page.getByRole('button', { name: 'Publish quiz' }).click();
  }
  await expectRecord(page, app, label);
}

async function expectRecord(page: Page, app: App, label: string) {
  if (app === 'field-ledger') {
    await nav(page, 'QR Sync');
    await expect(page.getByRole('checkbox', { name: new RegExp(label) })).toHaveCount(1);
  } else {
    await expect(page.getByRole('heading', { name: label, exact: true })).toBeVisible();
  }
}

for (const app of apps) {
  test(`${app}: own scoped worker beside the harness, offline reload and reopen keep records`, async ({ page, context }) => {
    // Visit the harness first: its /carrysync-kit/ worker must not take over the nested app.
    await page.goto(base.href);
    await page.waitForFunction(async () => !!(await navigator.serviceWorker.getRegistration()), null, { timeout: 30000 });
    await open(page, app);
    await ready(page, app);
    const scopes = await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).map((registration) => registration.scope).sort());
    expect(scopes).toEqual([base.href, appUrl(app)].sort());

    const label = `Offline ${app} ${Date.now()}`;
    await createRecord(page, app, label);
    const cachesBefore = await page.evaluate(async () => (await caches.keys()).sort());

    await context.setOffline(true);
    await page.reload();
    await ready(page, app);
    await expectRecord(page, app, label);

    // A new tab after closing the old one: a real navigation served from the app's cache.
    const url = page.url();
    await page.close();
    const reopened = await context.newPage();
    await reopened.goto(url);
    await ready(reopened, app);
    await expectRecord(reopened, app, label);
    // Shell caches only: no record, payload or runtime response was added while offline.
    expect(await reopened.evaluate(async () => (await caches.keys()).sort())).toEqual(cachesBefore);
    await context.setOffline(false);
  });

  test(`${app}: closed browser profile reopens offline before the first navigation`, async () => {
    const directory = await mkdtemp(join(tmpdir(), `carrysync-${app}-profile-`));
    let context: BrowserContext = await chromium.launchPersistentContext(directory, { channel: 'chrome', headless: true });
    try {
      let page = context.pages()[0] ?? await context.newPage();
      await open(page, app);
      await ready(page, app);
      const label = `Restart ${app} ${Date.now()}`;
      await createRecord(page, app, label);
      await context.close();

      context = await chromium.launchPersistentContext(directory, { channel: 'chrome', headless: true, offline: true });
      page = context.pages()[0] ?? await context.newPage();
      await page.goto(appUrl(app));
      await ready(page, app);
      await expectRecord(page, app, label);
    } finally {
      await context.close();
      await rm(directory, { recursive: true, force: true });
    }
  });
}

test('field-ledger: offline camera scan uses the cached WASM decoder, then review → confirm', async () => {
  const event: SyncEvent = {
    app: 'field-ledger', type: 'stock.moved', id: crypto.randomUUID(), deviceId: crypto.randomUUID(),
    createdAt: new Date().toISOString(), data: { productId: 'Camera Rice', quantityDelta: 3 },
  };
  await withCamera(serializeEvents('field-ledger', [event]), async (page, context) => {
    await open(page, 'field-ledger');
    await ready(page, 'field-ledger');
    await context.setOffline(true);
    await page.reload();
    await ready(page, 'field-ledger');
    await nav(page, 'QR Sync');
    await page.getByRole('button', { name: 'Start camera', exact: true }).click();
    const confirm = page.getByRole('button', { name: 'Confirm import', exact: true }).first();
    await expect(confirm).toBeVisible({ timeout: 20000 });
    // Scanning only reviews: nothing is stored before explicit confirmation.
    await expect(page.getByRole('checkbox', { name: /Camera Rice/ })).toHaveCount(0);
    await confirm.click();
    await expect(page.getByRole('checkbox', { name: /Camera Rice/ })).toHaveCount(1);
    expect(await page.evaluate(() => window.cameraTracks.length > 0 && window.cameraTracks.every((track) => track.readyState === 'ended'))).toBe(true);
    await context.setOffline(false);
  }, base.origin);
});

test('apps publish only built files: source, env and unknown paths return 404', async ({ request }) => {
  for (const app of apps) {
    for (const relative of ['src/main.tsx', 'src/services/carrysync.ts', 'package.json', '.env', 'assets/missing.js']) {
      expect((await request.get(new URL(relative, appUrl(app)).href)).status(), `${app}/${relative}`).toBe(404);
    }
    const info = await (await request.get(new URL('build-info.json', appUrl(app)).href)).json();
    expect(info.commit).toMatch(/^(?:local-unversioned|[0-9a-f]{40})$/);
  }
});

for (const width of [320, 390]) {
  test(`both apps fit a ${width}px phone on every tab, with the tab bar as the only navigation`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height: 740 } });
    const page = await context.newPage();
    for (const app of apps) {
      await page.goto(appUrl(app));
      const tabs = page.locator('nav:visible');
      await expect(tabs).toHaveCount(1);
      await expect(tabs.getByRole('button')).toHaveCount(5);
      for (const tab of await tabs.getByRole('button').all()) {
        await tab.click();
        await expect(tab).toHaveAttribute('aria-current', 'page');
        const box = await page.evaluate(() => ({
          page: document.documentElement.scrollWidth <= window.innerWidth,
          // Clipped content would not widen the page, so check the controls themselves too.
          controls: [...document.querySelectorAll('main button, main input, main select, main textarea')]
            .filter((element) => element.getClientRects().length > 0 && element.getAnimations({ subtree: false }).length === 0)
            .every((element) => element.getBoundingClientRect().right <= window.innerWidth + 1),
        }));
        expect(box, `${app} ${await tab.getAttribute('aria-label')}`).toEqual({ page: true, controls: true });
      }
    }
    await context.close();
  });
}
