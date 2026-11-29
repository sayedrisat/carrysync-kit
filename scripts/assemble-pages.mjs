// Claude Code: assemble the GitHub Pages site. The verified camera harness stays at the site root
// (existing phone URL, scope and data unchanged); each app gets its own subdirectory and worker scope:
//   /carrysync-kit/              camera harness
//   /carrysync-kit/field-ledger/ FieldLedger PWA
//   /carrysync-kit/quiz-relay/   QuizRelay PWA
// Worker caches are named by scope path, so the three never touch each other's caches.
import { cp, rm, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const path = (relative) => fileURLToPath(new URL(`../${relative}`, import.meta.url));
const out = path('dist/pages/');
const parts = [
  ['packages/carrysync-camera/harness/dist/', ''],
  ['apps/field-ledger/dist/', 'field-ledger/'],
  ['apps/quiz-relay/dist/', 'quiz-relay/'],
];
for (const [source] of parts) {
  for (const required of ['index.html', 'sw.js', 'manifest.webmanifest']) {
    await stat(path(source + required)).catch(() => { throw new Error(`${source}${required} missing: run npm run build:pages.`); });
  }
}
await rm(out, { recursive: true, force: true });
for (const [source, target] of parts) await cp(path(source), out + target, { recursive: true });
console.log(`Pages site assembled in dist/pages: harness at /, apps at ${parts.slice(1).map(([, target]) => '/' + target).join(' and ')}.`);
