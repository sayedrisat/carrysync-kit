# Frontend handoff — FieldLedger aur QuizRelay

CarrySync Kit ka goal simple hai: **same TypeScript SDK, do independent apps, QR ke through chhota structured data exchange**. Transfer ke time server, internet, Bluetooth pairing ya Wi-Fi ki zaroorat nahi honi chahiye. _(Update 2026-11-29: dono apps ab persistent hain aur HTTPS par offline PWA ki tarah deploy hote hain; neeche latest section dekho.)_ Shuru mein yeh Day 1 developer demo tha.

## Kaun kya own karega?

- **Lead engineer:** `packages/carrysync-core/`, protocol, validation, event IDs, merging/conflicts, IndexedDB, PWA infrastructure, tests, CI aur integration.
- **Tum:** React components, screens, forms, UX, responsive styling, QR scanner/generator presentation, app-local services aur mock data.
- Core schema/API change chahiye toh pehle lead se contract discuss karo. Core logic ko apps mein copy mat karna. SDK `@carrysync/core` se import hoga.

Abhi ke `App.tsx` pages sirf SDK check karne ke liye hain. Inko apne actual UI se replace kar sakte ho. Scanner library/UX tum integrate karoge; camera se mila **text** real SDK validate karega. UI ke andar merge/serialization engine dobara mat banana.

## Clone, install aur branch

Node 24 LTS + npm 11 use karo. Repository root se ek hi installation karo:

```bash
git clone https://github.com/sayedrisat/carrysync-kit.git
cd carrysync-kit
nvm install
nvm use
npm ci
git switch main
git pull --ff-only origin main
git switch -c feature/frontend
git push -u origin feature/frontend
```

`feature/frontend` agar pehle se hai toh `git fetch origin` ke baad `git switch --track origin/feature/frontend` use karo (agar local branch nahi hai). Local branch already hai toh `git switch feature/frontend`. Existing history ko overwrite ya force-push mat karo. Push permission ke liye lead ko tumhara GitHub username chahiye; abhi koi collaborator invitation send nahi hua hai. Permission aane tak local commits kar sakte ho, ya fork-based PR bana sakte ho.

## Dono apps start karo

Terminal 1, repository root:

```bash
npm run dev:field
# http://127.0.0.1:5173
```

Terminal 2, repository root:

```bash
npm run dev:quiz
# http://127.0.0.1:5174
```

App folders mein separate `npm install` mat karna. Workspace symlink se same SDK milega. Start commands core build kar dete hain. Core edit ho raha ho toh lead `npm run dev:core` watcher chala sakta hai.

## Folder structure

Har app independent hai. Ye recommended structure hai; `pages/`, `hooks/`, `types/` tum zaroorat par add kar sakte ho:

```text
apps/field-ledger/src/       apps/quiz-relay/src/
  components/                 components/   # reusable app UI
  pages/                      pages/        # proposed: app screens
  hooks/                      hooks/        # proposed: presentation hooks
  services/carrysync.ts        services/carrysync.ts
  mocks/sample.ts             mocks/sample.ts
  mocks/mock-event-service.ts  mocks/mock-event-service.ts
  types/                      types/        # proposed: view models
  App.tsx                     App.tsx
```

_(Historical, Day 1.)_ `services/carrysync.ts` tab memory-only adapter tha; ab live apps `openFieldLedger()` / `openQuizRelay()` use karte hain (persistent). `mocks/` ke services optional UI prototypes hain; woh sync engine nahi hain aur QR import/export implement nahi karte. Koi mock backend server nahi chahiye.

## Implemented frontend contract

Full types/examples: [api-contract.md](api-contract.md). Ye methods **abhi implemented** hain:

```ts
import { CarrySyncError } from '@carrysync/core';
import { carrysync } from './services/carrysync';

const event = await carrysync.createEvent({
  type: 'stock.moved', data: { productId: 'rice', quantityDelta: 5 },
});
const events = await carrysync.listEvents();
// User ko selected records dikhao; phir explicit Share action par call karo.
const qr = await carrysync.prepareExport([event]);
// qr = { svg, payload, bytes, eventCount }; SVG ko image ki tarah render karo.
try {
  const result = await carrysync.importPayload(qr.payload);
  // { added, duplicates, total }; fail hua toh poora batch reject hota hai.
  console.log(result, carrysync.getStatus(), events.length);
} catch (error) {
  if (error instanceof CarrySyncError) console.error(error.code, error.message);
}
```

QuizRelay ka adapter `'quiz-relay'` app ID use karta hai. Uske `sample.ts` mein `quiz.published` example hai. `quiz.answered` bhi core mein validate hota hai, lekin grading aur quiz-reference checks abhi planned hain. FieldLedger payload QuizRelay mein import nahi hoga.

`createEvent` form values ko validate karke memory store mein insert karta hai. `listEvents` accepted event set deta hai; ye inventory totals ya teacher results nahi hai. `getStatus()` last completed **local import** batata hai, remote delivery ya online/offline status nahi. Busy/pending UI apne component state se handle karo.

Errors ko friendly language mein map karo: `WRONG_APPLICATION` → correct app kholo, `PAYLOAD_TOO_LARGE` → kam records select karo, `CONFLICTING_EVENT` → operation stop karke review dikhao. Invalid scan par success toast mat dikhao. Duplicate import normal hai; inventory ko do baar increment mat karo.

**Proposed, NOT implemented:** teammate apps mein persistent/camera wiring, inventory projection, quiz results/grading, core status subscriptions, multipart QR aur installed offline PWA. Optional camera adapter ka review/confirm API ab implemented hai; neeche Phase 3 integration dekho. UI mock ko real sync proof mat samajhna.

## Mocks ke saath UI kaise banao?

`src/mocks/sample.ts` sirf public demo input hai; current developer page isko **real SDK** ke through create karta hai. Optional `createMockEventService()` app ke `src/mocks/mock-event-service.ts` se import kar sakte ho. Ye sirf `createEvent` aur `listEvents` ka matching shape deta hai, validation/persistence/sync nahi.

Presentation component ko `Pick<CarrySyncClient<'field-ledger'>, 'createEvent' | 'listEvents'>` jaisa typed service prop do (QuizRelay mein app ID badal do). Prototype mein mock service inject karo; integration mein same prop par `carrysync` inject karo. QR screens hamesha real adapter use kar sakti hain. Ek screen ka happy-path mock complete ho jaane ka matlab SDK integration complete nahi hai.

QR plaintext hota hai. Names, phone numbers, tokens, passwords ya private student/inventory data fixtures mein mat rakhna. Selected records ka review aur explicit share action rakho. User-scanned text ko `dangerouslySetInnerHTML` mein kabhi mat daalna.

## Git aur integration workflow

Chhote commits rakho, jaise `feat(field-ledger): add product list screen`. App ownership boundary follow karo; lockfile ya SDK dependency change pe lead ke saath coordinate karo. Apne branch par latest main lane ke liye:

```bash
git fetch origin
git merge origin/main
npm ci
npm run check
npm run test:browser
git push
gh pr create --base main --head feature/frontend --title "feat: add frontend screens"
```

PR mein screens, implemented interactions, mock vs real behavior aur checked viewport sizes mention karo. Lead contract aur integration review karega. Main par direct unfinished UI push mat karo. Merge ke baad lead IndexedDB/domain service wire karega; presentation components ko storage implementation jaanna nahi chahiye. Physical phones par transfer test abhi baaki hai.


## Phase 2 update — persistent adapter ready, UI files unchanged

`@carrysync/indexeddb` ab implemented aur browser-tested hai. _(Historical: Phase 2 ke time app services memory-only the; ab dono apps persistent domain runtime use karte hain.)_ Teammate app wiring `feature/frontend` par coordinate karega. Approved core branch se code available hone ke baad dependency manifest mein `"@carrysync/indexeddb": "0.1.0"` add karna, root se `npm install` karke lockfile coordinate karna; package registry par published nahi hai, workspace se resolve hoga.

App service ko async factory se initialize kar sakte ho; component ko loading/error state handle karna hoga:

```ts
import { createClient } from '@carrysync/core';
import { IndexedDbEventStore, getOrCreateDeviceId, openDb } from '@carrysync/indexeddb';

export async function initializeCarrySync() {
  const db = openDb('carrysync-v1');
  const store = new IndexedDbEventStore(db);
  try {
    const client = createClient('field-ledger', store, await getOrCreateDeviceId(db));
    return { client, close: () => db.close() };
  } catch (error) {
    db.close();
    throw error; // UI mein CarrySyncError code/message handle karo.
  }
}
```

QuizRelay mein app ID `'quiz-relay'` use karo. Same origin + DB name + browser profile par apps identity share kar sakte hain, lekin events app ID se isolated hain. Current ports `5173` aur `5174` alag origins hain: unki database identity/store bhi alag hogi, jo QR exchange ke liye valid hai. Dono apps same device samajhkar identity equality assume mat karo.

## Phase 3 — JavaScript React camera integration

`@carrysync/camera` compiled JavaScript ES modules export karta hai; JS/JSX React frontend mein TypeScript adopt karna zaroori nahi. UI folders unchanged hain. Teammate apne branch par app dependencies mein `"@carrysync/camera": "0.1.0"` aur `"@carrysync/indexeddb": "0.1.0"` add karke root se `npm install` karega. Lockfile coordinate karna. Development se pehle `npm run build:camera` run karo; core/storage/camera assets build ho jayenge.

Parent service ko pehle async initialize karo (Phase 2 snippet above). Stable `client` aur destination `app` prop pass karo; pending initialization par loading/error UI rakho. Component ek scanner own karega:

```jsx
import { useEffect, useRef, useState } from 'react';
import { CameraScanner } from '@carrysync/camera';
import wasmUrl from '@carrysync/camera/decoder.wasm?url';

export function CameraReceiver({ app, client }) {
  const videoRef = useRef(null);
  const scannerRef = useRef(null);
  const [camera, setCamera] = useState({ state: 'idle' });
  const [transfer, setTransfer] = useState({ state: 'idle' });
  const [text, setText] = useState('');

  useEffect(() => {
    const scanner = new CameraScanner({ app, importer: client, wasmUrl });
    scannerRef.current = scanner;
    const offCamera = scanner.subscribe(setCamera);
    const offImport = scanner.imports.subscribe(setTransfer);
    return () => {
      offCamera(); offImport(); scanner.dispose();
      if (scannerRef.current === scanner) scannerRef.current = null;
    };
  }, [app, client]);

  return <>
    <video ref={videoRef} muted playsInline />
    <button disabled={transfer.state === 'importing'} onClick={() => {
      if (videoRef.current) void scannerRef.current?.start(videoRef.current);
    }}>Start camera</button>
    <button onClick={() => scannerRef.current?.stop()}>Stop camera</button>
    <p role="status">{camera.message || camera.state}</p>
    <textarea value={text} onChange={(event) => setText(event.target.value)} aria-label="Scanner text" />
    <button disabled={transfer.state === 'importing'} onClick={() => scannerRef.current?.reviewText(text)}>Review text</button>
    {transfer.state === 'review' && <>
      <pre>{JSON.stringify(transfer.envelope.events, null, 2)}</pre>
      <button onClick={() => { void scannerRef.current?.imports.confirmImport(); }}>Confirm import</button>
      <button onClick={() => scannerRef.current?.imports.clear()}>Cancel</button>
    </>}
    <p role="status">{transfer.message || transfer.state}</p>
  </>;
}
```

FieldLedger mein `app="field-ledger"`, QuizRelay mein `app="quiz-relay"`; client bhi wahi app-bound hona chahiye. Destination switch karte waqt `<CameraReceiver key={app} app={app} client={client} />` se component remount karo taaki old review/status retain na ho. Teacher quiz publish ya student answer banane ka UI/domain flow tum own karte ho; scanner dono apps ke supported core envelopes ko same tarah handle karega.

Camera par QR milte hi stream stop hoti hai; explicit Confirm ke bina store change nahi hota. Valid preview ka matlab conflict-free commit nahi: `CONFLICTING_EVENT` confirmation par aa sakta hai. `duplicate` normal result hai; totals dobara increment mat karo. Error states mein core `WRONG_APPLICATION`, `INVALID_PAYLOAD`, `PAYLOAD_TOO_LARGE` aur camera `PERMISSION_DENIED` / `CAMERA_UNAVAILABLE` ko friendly UI do. No visible QR hona normal scanning state hai.

Start user button se karo. HTTPS/localhost required; phone par plain LAN HTTP camera support nahi deta. Same-origin `decoder.wasm` Vite bundle mein aa jayega; CDN ki zaroorat nahi. `@carrysync/camera/notices?url` ko bhi bundle/link karke decoder attribution rakho. Manual-only screen ke liye `QrImportSession(app, client)` use kar sakte ho; WASM/camera ki zaroorat nahi.

Unmount par dono subscriptions remove aur scanner dispose karo. DB app service own karega; har scanner unmount par shared DB close mat karo. Stop/dispose already-confirmed import ko undo nahi karta. Permission dialog browser API se dismiss nahi hota; late grant ki stream adapter turant release karta hai. Disposed scanner se camera restart ke liye new instance chahiye.

Working plain-JS reference: `packages/carrysync-camera/harness/main.js`, run `npm run dev:camera`. Full contract: [camera-transport.md](camera-transport.md). [Phone acceptance](phone-acceptance.md) mein new Phase 4 device checks hain. Warmed open-page offline flow desktop par tested hai; Phase 4 mein built harness offline reload/reopening implement aur desktop-browser tests mein verify karta hai; neeche PWA handoff dekho.

`npm run build:indexeddb` core + adapter build karega. `getOrCreateDeviceId` stable UUID deta hai; UUID khud generate karke refresh par replace mat karna. `new IndexedDbEventStore()` default DB bhi use kar sakta hai; public `store.db` lifecycle ke liye available hai. Callback transforms synchronous hain; scanner text `client.importPayload` ko do. Durable storage ready hone ka matlab PWA caching ya airplane-mode reopening ready nahi hai. Phase 3 two-phone passes user-reported hain; Phase 4 offline reopening phone tests alag se karne hain.


## Merged APIs aur free HTTPS test handoff (2026-11-03)

Phase 3 [PR #3](https://github.com/sayedrisat/carrysync-kit/pull/3) se main mein merge ho gaya; Phase 2 storage APIs bhi main par hain. Pehle latest reviewed main ko apne frontend branch mein safely integrate karo; private workspace packages npm registry par published nahi hain. App UI changes is hosting task mein nahi kiye gaye.

| Local package | JavaScript imports / ownership |
| --- | --- |
| `@carrysync/core` | `createClient`, existing event/QR validation/import/error types and functions |
| `@carrysync/indexeddb` | `openDb`, `IndexedDbEventStore`, `getOrCreateDeviceId`; app service owns DB lifetime |
| `@carrysync/camera` | `CameraScanner`, `QrImportSession`; component owns scanner/observer lifetime |
| Camera assets | `@carrysync/camera/decoder.wasm?url` and `@carrysync/camera/notices?url`, bundled on the same origin |

JavaScript service initialization (no TypeScript required):

```js
import { createClient } from '@carrysync/core';
import { IndexedDbEventStore, getOrCreateDeviceId, openDb } from '@carrysync/indexeddb';
import { CameraScanner } from '@carrysync/camera';
import wasmUrl from '@carrysync/camera/decoder.wasm?url';

export async function initializeSync(app) {
  const db = openDb('carrysync-v1');
  try {
    const client = createClient(app, new IndexedDbEventStore(db), await getOrCreateDeviceId(db));
    return {
      client,
      createScanner: () => new CameraScanner({ app, importer: client, wasmUrl }),
      close: () => db.close(),
    };
  } catch (error) {
    db.close();
    throw error;
  }
}
// FieldLedger: await initializeSync('field-ledger')
// QuizRelay:   await initializeSync('quiz-relay')
```

Upar wala React example use karo: stable client prop, explicit user Start, render `review` events, phir Confirm. Unmount par both unsubscribe + `scanner.dispose()`; shared DB ko scanner component unmount par close mat karo. `QrImportSession` manual-only fallback bhi deta hai. Import status ko inspect karo; normal errors states mein aate hain, automatic success assume mat karo.

Free hosted harness target: **https://sayedrisat.github.io/carrysync-kit/**. Page par source commit aur local device UUID visible hain. Hosting origin change hone se IndexedDB store/identity alag honge; localhost ke records hosted origin mein automatically appear nahi honge. Same origin par app IDs events ko isolate karte hain. No server/API keys required.

[Concise phone checklist](phone-acceptance.md) aur [blank evidence template](templates/phone-test-evidence.md) use karo. Phase 3 phone passes user-reported hain; new Phase 4 device checks NOT RUN hain. Desktop synthetic camera/PWA results ko phone results mat bolna. [Deployment guide](https-deployment.md) mein same-origin WASM/assets, rebuild aur fallback instructions hain.


## Phase 4 PWA handoff (Codex, 2026-11-03)

**Harness mein implemented:** validated localStorage app selection, generated versioned Service Worker, manifest/icons, all-JS/CSS/WASM precache, truthful offline readiness/retry, safe waiting updates. [Lifecycle/build contract](offline-pwa.md) dekho. `@carrysync/core`, `@carrysync/indexeddb` aur `@carrysync/camera` ke APIs unchanged hain; upar ke JavaScript service/React receiver examples still apply. Teammate `apps/field-ledger` aur `apps/quiz-relay` UI mein koi PWA wiring automatically add nahi hui.

Dono frontend apps integrate karte waqt:

1. Stable `openDb` name + `getOrCreateDeviceId(db)` + app-bound `createClient` service retain karo. Reload/update par DB delete/rename, UUID regenerate ya memory store pe fallback mat karo. React unmount par scanner subscriptions/dispose handle karo; shared DB service lifetime app own kare.
2. Har **deployed app build** ke actual shell, JS/CSS, lazy decoder JS, `decoder.wasm?url`, notices, manifest/icons ko build manifest se precache karo. Sirf initially imported chunks cache karna enough nahi. Harness worker ko compiled filename list ke bina copy mat karo; its `scripts/build-offline.mjs` is bound to the harness output directory. Configure an equivalent output-specific build step per frontend.
3. Relative Vite `base`, manifest scope/start URL, worker location/scope aur actual HTTPS deployment path match karo. Agar apps separate `/field-ledger/` and `/quiz-relay/` paths par deploy hote hain, each worker gets its own non-overlapping scope/cache prefix. Agar ek shell mein dono app modes hain, one worker should own that shell. Harness `/carrysync-kit/` scope ke andar nested workers deploy karna ho to navigation/cache ownership explicitly design/test karo; overlapping old workers silently mat chhodo.
4. Production-only registration example (JavaScript):

   ```js
   if (import.meta.env.PROD && 'serviceWorker' in navigator) {
     const registration = await navigator.serviceWorker.register(
       new URL('./sw.js', document.baseURI),
       { scope: './', updateViaCache: 'none' },
     );
     // Registration alone does NOT mean ready. Reuse/adapt the harness
     // offline.js controller + CHECK_OFFLINE MessageChannel verification
     // and real readiness/error/retry UI for your frontend's actual entry script.
     // A waiting update should ask users to finish work and close all app tabs.
     console.info('Service Worker registered:', registration.scope);
   }
   ```

5. Keep cache updates separate from IndexedDB migrations. Never force a reload while reviewing/importing, clear site storage on activation, or cache QR payloads/records/frames/auth/API responses. Retain current CSP with same-origin scripts/WASM/connect policy. Worker readiness must verify every essential cached resource and match the executing entry, not just `navigator.serviceWorker.ready` or `navigator.onLine`.
6. Repeat selection/isolation, offline reload, all-tabs-closed reopen, retained-browser-profile restart, offline WASM camera, QR generation/import, UUID preservation, failed-install and update tests **against each app's production artifact**. Harness success does not certify future frontend builds. Test Android/iOS separately with the [phone checklist](phone-acceptance.md).

Use the existing plain-JS imports above; no TypeScript rewrite or SDK protocol/merge duplication is needed. The worker only serves static code/assets; the current client/store still performs all validation, transactions and duplicate/conflict handling offline.


## Domain services ready — `@carrysync/domain` (Claude Code, 2026-11-14)

Inventory balances, stock history, warnings, quiz publish/answer/grading aur multi-QR export ab ready hain. UI files change nahi kiye gaye. Apni app ki dependencies mein `"@carrysync/domain": "0.1.0"` (aur camera ke liye `"@carrysync/camera": "0.1.0"`) add karo, root se `npm install` karo aur lockfile lead ke saath coordinate karo. `npm run dev:field` / `dev:quiz` ab poora SDK (`build:sdk`) build karte hain.

```js
import { openFieldLedger } from '@carrysync/domain/indexeddb';  // QuizRelay: openQuizRelay
let runtime;
export const getFieldLedger = () => (runtime ??= openFieldLedger()); // ek baar per page (StrictMode safe)
```

- **FieldLedger:** `service.recordMovement({ productId, direction: 'in' | 'out', quantity })`, `getInventory()` (`products`, `warnings`, `totals`), `getHistory({ productId })`, `prepareExport(selectedEventIds)`. Isse QR list milti hai; "1 of N" dikhao, har QR alag se import hota hai.
- **QuizRelay teacher:** `publishQuiz({ title, questions: [{ prompt, options, correctOptionIndex }] })`, `prepareQuizExport(quizId)`, `getResults(quizId)`. **Student:** `getStudentQuiz(quizId)` (isme answer key kabhi nahi hota), `submitAnswers(quizId, { q1: 0 })`, `prepareResponseExport(quizId)`.
- **Scan:** `new CameraScanner({ app: service.app, importer: service, wasmUrl })`. Review screen par `await service.previewImport(text)` dikhao, phir Confirm. Data change hone par `service.onChange(refresh)` UI refresh karta hai.
- **Errors:** `describeError(error).message` dikhao; form errors ke liye `error.details.field` use karo.

Full API, policies aur JSX examples: [packages/carrysync-domain/README.md](../packages/carrysync-domain/README.md) aur [api-contract.md](api-contract.md#implemented-domain-layer-carrysyncdomain-claude-code-2026-11-14).


## FieldLedger frontend integration update — 2026-11-19

The earlier developer-demo notes are historical for FieldLedger. The frontend branch now uses a cached `openFieldLedger()` runtime from `@carrysync/domain/indexeddb`, rather than the old memory client or unused localStorage inventory mock. Dashboard/inventory/history derive from real persisted domain events; changes refresh subscribers. The frontend provides stock forms, selected-event QR export batches, camera/manual import and explicit confirmation. QuizRelay remains the existing memory-backed demo.

Manual previews retain their exact payload and are invalidated by text editing; a late preview result after editing/cancellation/camera import is discarded. Confirmation imports only the reviewed text. The integration tests cover both completed and pending preview substitution, real same-origin WASM camera decoding, duplicate-safe confirm and camera cleanup. Local full validation passed: 152 unit/property tests and 37 browser tests, zero final failures/skips. Remote checks/merge results are recorded in the PRs/Actions.

Authorship: Saumya's frontend implementation is preserved. Codex contributes integration review, the previously supplied browser-test update, the narrow preview guard and new regression tests. Core, IndexedDB, camera and domain source APIs and genuine Kiro specs remain unchanged. The existing Pages workflow still uploads only the camera harness. FieldLedger frontend static hosting/PWA wiring and physical-phone UI acceptance remain separate work; harness offline results do not certify the frontend app.

## Apps ab HTTPS par offline PWA hain (Claude Code, 2026-11-29)

- **URLs:** https://sayedrisat.github.io/carrysync-kit/field-ledger/ aur https://sayedrisat.github.io/carrysync-kit/quiz-relay/ (`main` merge hote hi deploy). Harness `/carrysync-kit/` par wahi hai.
- **App source mein kuch change nahi hua.** Manifest, icons, service worker aur readiness script build time par add hote hain (`npm run build:pages`). Locally test: `npm run build:pages && npm run preview:pages` → http://127.0.0.1:5178/carrysync-kit/field-ledger/.
- **Tumhara kaam (UI):** user ko dikhana ki offline ke liye ready hai ya nahi. Example hook:

```jsx
import { useEffect, useState } from 'react';
export function useOfflineStatus() {
  const [state, setState] = useState(() => document.documentElement.dataset.carrysyncOffline ?? 'checking');
  useEffect(() => {
    const onChange = (event) => setState(event.detail.state);
    window.addEventListener('carrysync:offline', onChange);
    return () => window.removeEventListener('carrysync:offline', onChange);
  }, []);
  return state; // 'checking' | 'ready' | 'update-ready' | 'unavailable' | 'unsupported'
}
// 'ready' → "Ready for offline use ✓"; 'update-ready' → "Update ready: close all tabs and reopen";
// 'unavailable' → "Offline setup incomplete" + Retry button: window.carrysyncOffline?.check({ repair: true })
// Dev server (npm run dev:*) par service worker nahi hota, toh wahan state 'checking' hi rahega.
```

- `runtime.persistentStorage` (Promise<boolean>) batata hai ki browser ne data permanently rakhne ki permission di ya nahi. Optional hai, dikhana zaroori nahi.
- Naye files/assets add karna safe hai: build unhe automatically precache karta hai. Bas `src` ke andar absolute `/...` URLs mat likhna. Vite imports use karo, taaki subpath par bhi kaam kare.

## QuizRelay UI complete (Claude Code, 2026-12-02)

Saumya ke dashboard, builder, import aur student components ke upar baaki flow jod diya gaya hai (lead ki request par):

| Page | Kya karta hai | Files |
| --- | --- | --- |
| Scan & import | Camera ya pasted text → review → Confirm | `transfer/ImportPage.tsx`, `CameraImport.tsx`, `PayloadImport.tsx`, shared `ImportPreview.tsx` |
| My quizzes | Student quiz answer karta hai, phir "Share my answers" QR | `student/StudentPage.tsx` + existing student components |
| Results | Scores, har student ka row, question analytics | `result/*` |
| QR dialog | Quiz aur answers dono ke liye ek hi dialog | `transfer/QrShareDialog.tsx`, `QRDisplay.tsx` |

- `hooks/useQuizzes.ts` service kholta hai aur `onChange` par list refresh karta hai. Naye pages ko `service` aur `quizzes` props se do.
- Errors hamesha `lib/errors.ts` (`errorText`, `publishErrorText`) se dikhao, raw `error.message` nahi.
- Student ka naam QR mein nahi jaata. Student aur teacher dono ko same 8-character **student code** dikhta hai (`lib/student-code.ts`).
- "Offline ready" badge dono apps ke header mein hai. FieldLedger ka purana hard-coded "Online" label hata diya gaya.
- `dark:` classes ab `.app-shell.dark` follow karti hain, device setting nahi.

## Notun UI (Claude Code, 2026-12-03)

Dono apps `apps/shared/` use karte hain; rang har app ki apni `style.css` mein hain (FieldLedger teal + lime, QuizRelay violet + orange).

| File | Kya hai |
| --- | --- |
| `icon-art.ts`, `icons.tsx` | Apna icon set, QR modules se bana (10 x 10 grid). Naya icon: `icon-art.ts` mein 10 rows add karo. `lucide-react` hata diya gaya. |
| `ui.css` | Fonts (bundled, offline), buttons (`btn-primary`, `btn-spark`, `btn-quiet`), `field`, animations. `prefers-reduced-motion` respect hota hai. |
| `motion.tsx` | `RollingNumber`, `ModuleMeter`, `QrReveal`, `Viewfinder`, `Sheet`, `Toast`, `Loader` |
| `TabBar.tsx` | Phone par bottom tabs, desktop par sidebar |

`.app-shell * { transition-property: ... }` jaisa rule dobara mat likhna: wahi rule pehle saari Tailwind transitions band kar raha tha.
