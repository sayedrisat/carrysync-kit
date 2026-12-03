# Public SDK contracts — core and optional adapters

The core APIs below are exported from `@carrysync/core` (built ESM and TypeScript declarations). Optional persistence/camera APIs follow in their own package sections. Build from the root with `npm run build:core`. Package source internals are not application APIs. This workspace package is not published to the npm registry.

## Implemented types

```ts
type ApplicationId = 'field-ledger' | 'quiz-relay';
type EventBase = { id: string; deviceId: string; createdAt: string };
type SyncEvent = EventBase & (
  | { app: 'field-ledger'; type: 'stock.moved'; data: { productId: string; quantityDelta: number } }
  | { app: 'quiz-relay'; type: 'quiz.published'; data: {
      quizId: string; title: string;
      questions: { id: string; prompt: string; options: string[] }[];
    } }
  | { app: 'quiz-relay'; type: 'quiz.answered'; data: {
      quizId: string; participantId: string;
      answers: { questionId: string; optionIndex: number }[];
    } }
);
// AppEvent<A> selects the union members for app A.
// EventInput<A> selects { type, data } from each member for app A.
type Envelope = { protocol: 'carrysync'; version: 1; app: ApplicationId; events: SyncEvent[] };
type MergeResult = { events: SyncEvent[]; added: number; duplicates: number };
type ImportResult = { added: number; duplicates: number; total: number };
type QrExport = { payload: string; svg: string; bytes: number; eventCount: number };
type ImportStatus =
  | { state: 'idle' }
  | { state: 'success'; result: ImportResult }
  | { state: 'error'; code: ErrorCode; message: string };
```

These are explanatory definitions; import the generated types instead of copying them. Runtime constraints are stricter than primitive TS types; see [architecture](architecture.md). The current create/list/export results use `SyncEvent` rather than narrowing their return type to the application. Narrow by `event.type` when displaying domain data. Compile-time input scoping and runtime import scoping are both enforced.

## Implemented functions

| Export | Input → output | Behavior |
| --- | --- | --- |
| `createEvent<A>(app, deviceId, input)` | `A, string, EventInput<A> → SyncEvent` | Creates and validates an event with random UUID and current ISO timestamp; does not persist |
| `validateEvent(value, app)` | `unknown, ApplicationId → SyncEvent` | Validates and returns a detached normalized object |
| `serializeEvents(app, events)` | `ApplicationId, readonly SyncEvent[] → string` | Validates, canonicalizes, deduplicates and enforces envelope limits |
| `deserializePayload(payload, app)` | `string, ApplicationId → Envelope` | Size/version/schema/application checks; no storage mutation |
| `encodeQrPayload(app, events)` | `ApplicationId, readonly SyncEvent[] → Promise<QrExport>` | Serializes and renders byte-mode QR SVG (M correction, margin 4) |
| `decodeQrPayload(payload, app)` | `string, ApplicationId → Envelope` | Alias of `deserializePayload`; scanner text only |
| `payloadByteLength(payload)` | `string → number` | UTF-8 length |
| `mergeEvents(app, current, incoming)` | `ApplicationId, readonly unknown[], readonly unknown[] → MergeResult` | Validated deterministic union, throws on conflict; pure |
| `canonicalJson(value)` | `unknown → string` | Sorted-key JSON used by the v1 wire format; additive export for exact payload measurement |
| `mapStorageError(error)` | `unknown → CarrySyncError` | Maps unknown errors to `STORAGE_FAILED` with a safe generic message; passes through existing `CarrySyncError` unchanged |
| `createClient<A>(app, store, deviceId)` | `A, EventStore, string → CarrySyncClient<A>` | App-bound façade described below |

`applicationSchema` and `eventSchema` are also public Zod schemas for forms/tools. Prefer `validateEvent` to get structured SDK errors and destination-app enforcement. Constants: `PROTOCOL_VERSION = 1`, `MAX_PAYLOAD_BYTES = 1200`, `MAX_ENVELOPE_EVENTS = 20`. Do not rely on limits to select records silently; export may reject a single oversized quiz.

## Implemented frontend façade

```ts
import { createClient, InMemoryEventStore, CarrySyncError } from '@carrysync/core';

// Session-only demo identity. Persistent device identity is planned with IndexedDB.
const client = createClient('field-ledger', new InMemoryEventStore(), crypto.randomUUID());
const event = await client.createEvent({
  type: 'stock.moved', data: { productId: 'rice', quantityDelta: 5 },
});
const accepted = await client.listEvents();
// Show event to the user and obtain an explicit export action first.
const qr = await client.prepareExport([event]);
// Render qr.svg as an image; do not insert arbitrary scanned strings as HTML.
try {
  const result = await client.importPayload(qr.payload);
  console.log(result); // { added: 0, duplicates: 1, total: 1 }
} catch (error) {
  if (error instanceof CarrySyncError) console.error(error.code, error.message);
}
console.log(client.getStatus()); // last completed import only
console.log(accepted.length);   // 1
```

| Client method | Signature | Semantics |
| --- | --- | --- |
| `createEvent` | `(input: EventInput<A>) => Promise<SyncEvent>` | Validates and atomically inserts; no timestamp-based identity |
| `listEvents` | `() => Promise<SyncEvent[]>` | Detached accepted set, sorted by ID with supplied memory adapter |
| `prepareExport` | `(selected: readonly SyncEvent[]) => Promise<QrExport>` | Pure export; validates selection but does not require it to be already stored |
| `importPayload` | `(text: string) => Promise<ImportResult>` | Fully validates, then atomic merge; any invalid event/conflict rejects the whole batch |
| `getStatus` | `() => ImportStatus` | Detached snapshot of last completed import on this client instance; not network/persistence status |

Incoming duplicates inside one envelope are canonicalized before import; `duplicates` counts already stored unique incoming events. Raw `mergeEvents` counts every repeated incoming occurrence. Status does not report pending operations; UI should maintain its own busy state. With concurrent imports it records the last operation to finish. Error paths leave previously stored events unchanged if the adapter honors its transaction contract.

## Implemented storage port

```ts
interface EventStore {
  list(app: ApplicationId): Promise<SyncEvent[]>;
  update(
    app: ApplicationId,
    transform: (current: readonly SyncEvent[]) => readonly SyncEvent[],
  ): Promise<SyncEvent[]>;
}
```

`new InMemoryEventStore()` implements this contract within one JS realm. The callback is synchronous; adapters must serialize it with read and write, validate the complete result and return detached snapshots. Throwing aborts the operation. `update` can replace a set; ordinary client imports always merge. Treat the supplied adapter as trusted implementation code. The optional IndexedDB implementation is described below; the base core package still has no browser database dependency.

## Structured errors (implemented)

`CarrySyncError extends Error` has readonly `code: ErrorCode` and safe `message`.

| Code | Meaning / UI response |
| --- | --- |
| `INVALID_EVENT` | Event shape/field invalid; show form validation or decline import |
| `INVALID_PAYLOAD` | Bad JSON, envelope, fields, count or schema; no import |
| `PAYLOAD_TOO_LARGE` | More than 1,200 UTF-8 bytes; select fewer records |
| `UNSUPPORTED_VERSION` | Explicit version other than numeric 1; no silent migration |
| `WRONG_APPLICATION` | Envelope/event destination mismatch; open the correct app |
| `CONFLICTING_EVENT` | Same ID with different normalized content; stop and ask for manual review |
| `QR_GENERATION_FAILED` | Rendering failed; retry or select less data |
| `STORAGE_FAILED` | Adapter failed; existing data must remain intact under adapter contract |

No partial import result is returned on failure. Do not log complete scanned payloads or internal storage exceptions. Unknown storage exceptions are mapped to a generic safe message. Missing version is `INVALID_PAYLOAD`; an explicitly unsupported version is `UNSUPPORTED_VERSION`.

## Proposed APIs — NOT implemented

- Future DB schema migrations and storage health/quota reporting. `IndexedDbEventStore` and `getOrCreateDeviceId(db)` are implemented in the optional package below.
- Confirmation tokens and a conflict-recovery UI. A read-only `previewImport` is now implemented in `@carrysync/domain` (below); `importPayload` remains the authoritative commit.
- Core `subscribeStatus`; browser camera acquisition, lifecycle/permission states and reviewed imports are now implemented in the separate camera package below.
- Domain projections/grading are now implemented in `@carrysync/domain` (below).
- Multipart export/reassembly, acknowledgments, signatures/encryption and version migrations.

Frontend prototypes may define proposed presentation interfaces locally. Do not import nonexistent functions from core or display persistence/offline/remote-delivery success using mock responses.


## Implemented Phase 2 — optional `@carrysync/indexeddb`

Import these from **`@carrysync/indexeddb`**, not `@carrysync/core`. Build from the root with `npm run build:indexeddb`; both packages remain private local workspaces.

| Export | Signature | Behavior |
| --- | --- | --- |
| `CarrySyncDb` | `new CarrySyncDb(name: string)` | Low-level Dexie connection with schema v1 events/identity tables |
| `openDb` | `(name?: string) => CarrySyncDb` | Constructs a lazy connection; default name `carrysync-v1`, not a Promise |
| `IndexedDbEventStore` | `new IndexedDbEventStore(db?: CarrySyncDb)` | EventStore implementation; defaults to `openDb()`, exposes readonly `store.db` |
| `getOrCreateDeviceId` | `(db: CarrySyncDb) => Promise<string>` | Durable UUID; same DB/origin/profile returns same identity, including concurrent tabs |

```ts
import { createClient } from '@carrysync/core';
import { IndexedDbEventStore, getOrCreateDeviceId, openDb } from '@carrysync/indexeddb';

async function makeFieldLedgerClient() {
  const db = openDb('carrysync-v1');
  const store = new IndexedDbEventStore(db);
  const deviceId = await getOrCreateDeviceId(db);
  return createClient('field-ledger', store, deviceId);
}
// The owner should close store.db when disposing its connection.
```

`list` revalidates stored row keys/content, sorts by ID and returns detached snapshots. `update` performs read, synchronous transform, full validation and app-only replacement inside one readwrite transaction. The port supports replacement/removal; `client.importPayload` supplies the duplicate-safe conflict-checked union operation. Async/non-array callback results reject before writes. Only adapter-owned IDB promises are awaited inside transactions.

Malformed/conflicting batches commit nothing. Existing domain `CarrySyncError` instances are preserved; unknown storage/transform failures become generic `STORAGE_FAILED`, including blocked/denied opening, aborted writes and quota failures. The memory reference adapter retains its direct raw transform exception behavior. Advanced `db.open/delete/table` methods expose Dexie errors directly; the structured contract applies to EventStore and identity operations. A blocked opener is closed; once the blocking connection is released, create a fresh instance to retry. Corrupt persisted identity fails safely rather than generating a replacement.

Persistence requires the same database name, origin and browser storage profile. Browser eviction or explicit clearing removes data. Only schema v1 is shipped; future `version(N).stores(...).upgrade(tx => ...)` changes must preserve keys/events/identity or abort, and require dedicated migration tests. Populated v1 reopen, clean browser restart, shared-tab imports/conflicts, actual transaction abort and simulated quota failure are verified. PWA caching, app wiring, camera scanning and physical two-phone offline transfer remain separate work.


## Implemented Phase 3 — optional `@carrysync/camera`

Built ES JavaScript + declarations, with no React dependency; importing it does not request media or fetch a decoder. Base core remains independent of camera/Dexie/WASM. Full signatures and lifecycle/error contract: [camera-transport.md](camera-transport.md).

| Export | Purpose |
| --- | --- |
| `CameraScanner` | `new CameraScanner({ app, importer: client, wasmUrl })`; `start(video)`, `stop`, `dispose`, `getState`, `subscribe`, `reviewText`, readonly `imports` |
| `QrImportSession` | `new QrImportSession(app, client)`; shared manual/camera `reviewText`, `confirmImport`, `clear`, `getState`, `subscribe` |
| `CameraError` | Safe camera-specific error class; existing core `ErrorCode` remains unchanged |
| Type exports | `CameraErrorCode`, `CameraState`, `CameraScannerOptions`, `PayloadImporter`, `TransferState` |
| `@carrysync/camera/decoder.wasm` | Version-matched reader asset; Vite consumers import with `?url` |
| `@carrysync/camera/notices` | Third-party notices to distribute alongside the WASM |

Decoded text goes through existing `decodeQrPayload(text, app)` for review and `client.importPayload(text)` only after explicit confirmation. No merge/protocol logic is reimplemented. Core errors surface in transfer states, including wrong app, oversize, invalid QR text, unsupported version and conflicts. All-duplicate import results have state `duplicate`; valid review is not a conflict check against stored state.

The camera is one-shot: stop tracks after any decoded QR, then review/import or discard. Another explicit Start is required to rescan. HTTPS/localhost, permission denied, unavailable media, decoder failures and cleanup have separate states. Manual-only `QrImportSession` requires no WASM/camera access. Consumers must unsubscribe observers/dispose the scanner on component unmount; confirmed imports cannot be cancelled by stopping the camera.

JavaScript React + persistent-store integration: [frontend-handoff.md](frontend-handoff.md). Physical acceptance is [documented but unexecuted](phone-acceptance.md). Only warmed, already-open pages were tested with browser networking disabled; no installed PWA/offline-reopening guarantee is made.


## Implemented domain layer: `@carrysync/domain` (Claude Code, 2026-11-14)

Additive package; the core v1 protocol, 1,200-byte limit, existing exports and the `carrysync-v1` IndexedDB schema are unchanged. Full policies and JS/JSX examples: [packages/carrysync-domain/README.md](../packages/carrysync-domain/README.md).

| Entry | Main exports |
| --- | --- |
| `@carrysync/domain` | `measureExport(app, events, { maxBytes? }) → { bytes, eventCount, limit, fits }`; `planExportBatches(app, events, opts) → { batches[], totalEvents, limit }`; `renderExportPlan(client, plan) → QrBatch[]`; `previewImport(app, current, text) → ImportPreview`; `toCsv(headers, rows) → string`; `DomainError`; `describeError(error) → { source, code, message, details? }` |
| `@carrysync/domain/field-ledger` | `buildStockMovement(draft, known?)`, `normalizeProductKey`, `projectInventory(events, opts) → InventorySnapshot`, `listMovements(events, query) → StockMovement[]`, `checkMovement`, `createFieldLedgerService({ client, deviceId, inventory? })` |
| `@carrysync/domain/quiz-relay` | `prepareQuiz(draft) → { quizId, publish, answerKey, bytes }`, `getStudentQuiz`, `listQuizzes`, `buildAnswerSubmission`, `findSubmission`, `listUnmatchedResponses`, `gradeQuiz(events, key) → QuizResults`, `AnswerKeyStore`, `InMemoryAnswerKeyStore`, `createQuizRelayService({ client, deviceId, answerKeys })` |
| `@carrysync/domain/indexeddb` | `openFieldLedger({ dbName? })`, `openQuizRelay({ dbName?, answerKeyDbName? })` → `{ service, client, deviceId, persistentStorage, close }` (`persistentStorage: Promise<boolean>`, a best-effort `navigator.storage.persist()` request that never blocks or throws); `requestPersistentStorage()`; `IndexedDbAnswerKeyStore`, `openAnswerKeyDb` (database `carrysync-quiz-keys-v1`) |

Service methods. FieldLedger: `recordMovement`, `getInventory`, `getProduct`, `getHistory`, `planExport`, `prepareExport(eventIds)`, `previewImport`, `importPayload`, `onChange`. QuizRelay teacher: `publishQuiz`, `listQuizzes` (`hasAnswerKey`), `getResults`, `prepareQuizExport`, `listUnmatchedResponses`. QuizRelay student: `getStudentQuiz`, `submitAnswers`, `getMySubmission`, `prepareResponseExport`. Both: `previewImport`, `importPayload`, `onChange`. Services implement `PayloadImporter`, so they can be passed directly to `CameraScanner`.

**CSV export (2026-12-03).** `toCsv(headers, rows)` is a pure, dependency-free helper on the `@carrysync/domain` root entry: RFC 4180 quoting (quote only on `,` `"` CR LF, embedded quotes doubled), every record CRLF-terminated including the last, exactly one leading U+FEFF (callers pass the string to the Blob unchanged), and text cells — headers included — whose trimmed value starts with `=`, `+`, `-` or `@` get one `'` prepended against formula injection; numbers are emitted as `String(n)` and never prefixed. FieldLedger's History page exports the on-screen filtered list (columns `Product, Change, Balance after, Date, Source, Record ID`); QuizRelay's Results page exports `results.counted` only, one row per student (columns `Student, Score, Total, Percent, Submitted at, Q1..Qn`, student written as `"Student " + studentCode(participantId)`). Dates are local `YYYY-MM-DD HH:mm`. Limits: empty headers, a row length that differs from `headers.length`, or a non-finite number throw `DomainError('INVALID_INPUT', { field: 'headers' | 'rows' })`. Downloads are local Blob downloads (object URL revoked after 30 s); no network. The encoding is verified by property and unit tests plus Playwright download tests, but **the files have not yet been opened in Excel on a real device — Bangla rendering and formula neutralisation there are still unverified**.

`DomainErrorCode`: `INVALID_INPUT`, `EMPTY_SELECTION`, `EVENT_TOO_LARGE`, `INSUFFICIENT_STOCK`, `QUIZ_NOT_FOUND`, `AMBIGUOUS_QUIZ`, `ANSWER_KEY_MISSING`, `ANSWER_KEY_MISMATCH`, `ANSWER_KEY_CONFLICT`, `INVALID_ANSWER`, `ALREADY_SUBMITTED`, `KEY_STORE_FAILED`. Core `CarrySyncError` codes still pass through unchanged from import/storage paths.

Limits: answer keys are confidential from QR payloads and student views, but QR content is still plaintext and unauthenticated; any device can forge a `participantId` or stock movement. Publishing writes the private key first and removes it if the event write fails (two databases cannot share one transaction). Preview is advisory; import is authoritative.
