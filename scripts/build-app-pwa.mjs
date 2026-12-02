// Claude Code: turn a finished app build (vite build --base ./) into an installable offline PWA
// without changing teammate-owned app source. Usage: node scripts/build-app-pwa.mjs <field-ledger|quiz-relay>
import assert from 'node:assert/strict';
import { copyFile, readFile, readdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateServiceWorker } from './build-offline.mjs';

const apps = {
  'field-ledger': { name: 'FieldLedger by CarrySync', short: 'FieldLedger', description: 'Offline inventory and stock movements. Exchange records by QR without a network.', theme: '#00323a', background: '#f6faea' },
  'quiz-relay': { name: 'QuizRelay by CarrySync', short: 'QuizRelay', description: 'Offline classroom quizzes. Publish, answer and collect results by QR without a network.', theme: '#241046', background: '#faf7ff' },
};
const app = process.argv[2];
const config = apps[app];
if (!config) throw new Error(`Usage: node scripts/build-app-pwa.mjs <${Object.keys(apps).join('|')}>`);

const root = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const dist = root(`apps/${app}/dist/`);
const icons = root(`apps/${app}/pwa/`);
const commit = process.env.CARRYSYNC_BUILD_SHA || 'local-unversioned';
if (commit !== 'local-unversioned' && !/^[0-9a-f]{40}$/.test(commit)) throw new Error('CARRYSYNC_BUILD_SHA must be a full public Git commit hash.');

const htmlPath = join(dist, 'index.html');
let html = await readFile(htmlPath, 'utf8');
assert.ok(!html.includes('carrysync-offline.js'), `${app}: dist already processed; rebuild the app first.`);
for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
  assert.ok(match[1].startsWith('./') || match[1].startsWith('data:'), `${app}: asset "${match[1]}" is not relative. Build with --base ./ for subpath hosting.`);
}

await writeFile(join(dist, 'manifest.webmanifest'), JSON.stringify({
  id: './', name: config.name, short_name: config.short, description: config.description,
  start_url: './', scope: './', display: 'standalone', theme_color: config.theme, background_color: config.background,
  icons: [
    { src: './icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: './icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: './icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
}, null, 2) + '\n');
for (const icon of ['icon-192.png', 'icon-512.png']) await copyFile(join(icons, icon), join(dist, icon));
await copyFile(root('scripts/pwa/carrysync-offline.js'), join(dist, 'carrysync-offline.js'));
// The bundled fonts are under the SIL Open Font License, which travels with them.
const fonts = root('apps/shared/fonts/');
for (const file of await readdir(fonts)) if (file.startsWith('LICENSE-')) await copyFile(join(fonts, file), join(dist, 'assets', file));
await writeFile(join(dist, 'build-info.json'), JSON.stringify({ application: config.short, commit }) + '\n');

html = html
  .replace('</head>', `  <link rel="manifest" href="./manifest.webmanifest" />\n  <meta name="theme-color" content="${config.theme}" />\n  <link rel="icon" type="image/png" href="./icon-192.png" />\n  <link rel="apple-touch-icon" href="./icon-192.png" />\n</head>`)
  .replace('</body>', '  <script type="module" src="./carrysync-offline.js"></script>\n</body>');
assert.ok(html.includes('carrysync-offline.js') && html.includes('manifest.webmanifest'), `${app}: could not inject PWA tags.`);
await writeFile(htmlPath, html);

const { version } = await generateServiceWorker(dist);

// Verify the finished artifact: no source maps/env files/secrets, and the precache covers every file.
const files = [];
async function walk(directory, relative = '') {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    assert.ok(!entry.isSymbolicLink(), `${app}: symbolic link in artifact.`);
    if (entry.isDirectory()) { assert.equal(entry.name, 'assets', `${app}: unexpected directory ${entry.name}`); await walk(join(directory, entry.name), 'assets/'); }
    else files.push(relative + entry.name);
  }
}
await walk(dist);
const secrets = [/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/, /gh[pousr]_[A-Za-z0-9]{30,}/, /github_pat_[A-Za-z0-9_]{30,}/, /AKIA[0-9A-Z]{16}/, /\bsk-[A-Za-z0-9_-]{30,}/];
for (const file of files) {
  assert.match(file, /^(?:index\.html|sw\.js|manifest\.webmanifest|icon-(?:192|512)\.png|build-info\.json|carrysync-offline\.js|favicon\.svg|assets\/[A-Za-z0-9_.-]+\.(?:js|wasm|txt|css|svg|png|woff2?))$/, `${app}: unexpected artifact file ${file}`);
  if (/\.(?:wasm|png|woff2?)$/.test(file)) continue;
  const text = await readFile(join(dist, file), 'utf8');
  assert.ok(!secrets.some((pattern) => pattern.test(text)), `${app}: credential-like content in ${file}`);
}
assert.ok(files.some((file) => file.endsWith('.wasm')), `${app}: camera decoder WASM missing from artifact.`);
const worker = await readFile(join(dist, 'sw.js'), 'utf8');
const precache = JSON.parse(worker.match(/const entries = (\[[^;]+\]);/)[1]);
assert.deepEqual(precache.map(({ file }) => file), files.filter((file) => file !== 'sw.js').sort(), `${app}: precache does not cover the artifact exactly.`);
for (const { file, integrity } of precache) assert.equal(integrity, 'sha256-' + createHash('sha256').update(await readFile(join(dist, file))).digest('base64'));
console.log(`${config.short} offline PWA ${version.slice(0, 12)}: ${precache.length} precached files, scope-relative manifest, verified integrity.`);
