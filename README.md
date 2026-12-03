# CarrySync Kit

**One foundation. Two applications. Zero network required for data exchange.**

CarrySync Kit lets two phones exchange records by QR code, with no internet, server, account, Bluetooth pairing or Wi-Fi. It is a TypeScript SDK with two separate apps built on it, made for the **Skeleton Crew** category of Kiroween 2026.

| Try it | What it does |
| --- | --- |
| **[FieldLedger](https://sayedrisat.github.io/carrysync-kit/field-ledger/)** | Stock tracking for storerooms and shop counters with no signal |
| **[QuizRelay](https://sayedrisat.github.io/carrysync-kit/quiz-relay/)** | Classroom quizzes: publish, answer, collect and grade without a network |

No login is needed. Open an app once while online and wait for the **Offline ready** badge. After that it opens and works in airplane mode.

## Try it in two minutes

You need two phones, or one phone and a laptop with a camera. If a camera is not available, every QR code can also be copied and pasted as text.

**FieldLedger**

1. Open FieldLedger on both devices, wait for **Offline ready**, then turn on airplane mode.
2. On the first device tap **Add stock**, enter a product and a quantity, and confirm.
3. Open **QR Sync**, select the movement and generate the QR code.
4. On the second device open **QR Sync → Receive**, start the camera and scan it.
5. Check the stock change on screen and tap **Confirm import**. Scan the same code again: it is recognised as a duplicate and the stock does not change.

**QuizRelay**

1. The teacher creates a quiz, marks the correct answers and shares the quiz QR code. The code does not contain the answers.
2. The student scans it, answers, and shows their own answer QR code.
3. The teacher scans that code. The quiz is graded on the teacher's phone.

Stock history and quiz results can also be downloaded as CSV files for a spreadsheet.

Scan a FieldLedger code with QuizRelay, or the other way round, and the shared SDK rejects it.

![FieldLedger: stock overview, QR code for a movement, and the import review](docs/images/field-ledger.png)

![QuizRelay: quiz builder, quiz QR code, and class results](docs/images/quiz-relay.png)

## One skeleton, two apps

```text
  apps/field-ledger                 apps/quiz-relay
  stock and movements               quizzes and grading
           │                                │
           └───────────────┬────────────────┘
                           │
   @carrysync/domain       rules for each app, export batches, import preview
   @carrysync/camera       camera scanning, review before import
   @carrysync/indexeddb    durable storage and device identity
   @carrysync/core         records, validation, merge rules, QR format
```

Neither app has its own QR format, storage or merge code. They share four packages and differ in their record types, rules and interface.

| Package | Entry point | Responsibility |
| --- | --- | --- |
| `@carrysync/core` | [`src/index.ts`](packages/carrysync-core/src/index.ts) | Strict record schemas, the versioned QR envelope, duplicate-safe merging. No React, no database |
| `@carrysync/indexeddb` | [`src/index.ts`](packages/carrysync-indexeddb/src/index.ts) | Atomic IndexedDB transactions, safe across browser tabs |
| `@carrysync/camera` | [`src/index.ts`](packages/carrysync-camera/src/index.ts) | Camera lifecycle and a QR decoder that is bundled, so it works offline |
| `@carrysync/domain` | [`src/index.ts`](packages/carrysync-domain/src/index.ts) | Inventory balances, quiz grading, splitting a selection into QR codes, CSV export |

### How a transfer works

1. Every stock movement, quiz or answer is an immutable record with a random ID.
2. Selected records go into a QR code of at most 20 records and 1,200 bytes. Larger selections are split into several codes, which can be scanned in any order.
3. The receiving phone checks the size, version, app and every record before it shows a review. Nothing is stored until the user confirms.
4. The whole code is accepted or none of it. A known record is a duplicate and counts once. A record with a known ID but different content is a conflict and is rejected.

Two devices that hold the same compatible records show the same balances, whatever order they scanned in. Property-based tests check this with generated data.

## How we used Kiro

We worked on Kiro's free tier, so we spent its limited credits on two complete pieces of work.

**1. Offline storage: the riskiest part.** Kiro wrote the [requirements](.kiro/specs/persistent-offline-sync/requirements.md), [design](.kiro/specs/persistent-offline-sync/design.md) and [tasks](.kiro/specs/persistent-offline-sync/tasks.md) for saving records on a phone without losing or double-counting any. It listed the failures to survive before the storage code existed: the same code imported twice, two tabs writing at once, storage running out in the middle of a write. Those became the acceptance tests.

Kiro then created the storage package, the database schema, the first version of the device identity, the test suite that every storage adapter must pass, and the first tests. Commit [`df2f798`](https://github.com/sayedrisat/carrysync-kit/commit/df2f7985608191a2c046c02685c63775f7842fae) preserves that work as Kiro left it. Our November credits ran out partway through the tasks, and the spec showed exactly what was left.

**2. CSV export: one feature from spec to review.** Both apps can download their records for a spreadsheet. Kiro wrote the [spec](.kiro/specs/csv-export/requirements.md), the shared function, both buttons and all the tests. The commits keep each step:

| Step | What happened |
| --- | --- |
| [`ff3cf47`](https://github.com/sayedrisat/carrysync-kit/commit/ff3cf47) | The spec as Kiro first wrote it |
| [`cce9058`](https://github.com/sayedrisat/carrysync-kit/commit/cce9058) | Our review found five problems in the spec before any code existed, such as a student code like `00123456` turning into the number 123456 in Excel. Kiro corrected the spec, then wrote the property test and the code |
| [`a224a72`](https://github.com/sayedrisat/carrysync-kit/commit/a224a72) | Our review found that 237 of the 300 generated test tables had no rows. Kiro rebuilt the generator, then added both buttons and their browser tests |
| [`963bfbd`](https://github.com/sayedrisat/carrysync-kit/commit/963bfbd) | Documentation, and a read-only Kiro agent that reviewed the feature |

**Kiro setup in this repository**

- [Steering files](.kiro/steering) hold the product goals, scope, security rules, structure, conventions and testing standards.
- The [offline-privacy-reviewer](.kiro/agents/offline-privacy-reviewer.md) agent can only read. It checks a change against five rules, such as "answer keys never leave the teacher's phone" and "no network calls". It found no violations in the CSV export.
- A [hook](.kiro/hooks/verify-after-task.json) is set up to run lint, type checks and unit tests after a spec task is completed.

The rest of the project was built by the team with other AI assistants. This is who did what:

| Part | Built by |
| --- | --- |
| Day 1 SDK foundation, steering files, camera package, test harness | Sayed Risat with Codex |
| Storage spec, storage package, schema, identity, contract tests | Sayed Risat with Kiro; completed with Codex |
| CSV export: spec, code, tests, review agent | Sayed Risat with Kiro; reviewed with Claude Code |
| Domain package, offline app builds and deployment, QuizRelay student and results flows, current visual design | Sayed Risat with Claude Code |
| FieldLedger interface; QuizRelay dashboard, quiz builder and import | Saumya Chaudhary |

Details: [storage provenance](docs/phase-2-implementation.md), [camera work](docs/phase-3-implementation.md), [offline work](docs/offline-pwa.md).

## Run it locally

Node 24 and npm 11 are required. There are no API keys, environment variables or servers to set up.

```bash
git clone https://github.com/sayedrisat/carrysync-kit.git
cd carrysync-kit
npm ci
npm run dev:field   # FieldLedger on http://127.0.0.1:5173
npm run dev:quiz    # QuizRelay on http://127.0.0.1:5174 (second terminal)
```

The development servers have no offline mode. To try the offline builds exactly as they are deployed:

```bash
npm run build:pages && npm run preview:pages   # http://127.0.0.1:5178/carrysync-kit/
```

## Tests

```bash
npm run check          # lint, types, unit and property tests, builds, package import checks
npm run test:browser   # Playwright tests; needs Google Chrome
```

There are 168 unit and property tests and 48 browser tests. The browser tests read the QR codes the apps really draw, feed them to a simulated camera, reload and reopen both apps with networking disabled, and run a full quiz between separate teacher and student browsers. CI runs all of it on every pull request, and the live site is tested again after each deployment.

## Limits

- QR codes are readable by anyone who scans them. They are not encrypted or signed, so do not put secrets or personal data in them. QuizRelay identifies students by a random device code instead of a name.
- The app check stops accidental mix-ups, not forgery.
- Grading happens only on the device that published the quiz, because the answer key never leaves it.
- Data lives in the browser. Clearing site data deletes it.
- Two-phone transfer was confirmed by hand on an [early build](docs/evidence/2026-11-03-user-reported-phase-3.md). The automated tests run on desktop Chrome with a simulated camera.

## Documentation

[Architecture](docs/architecture.md) · [Public API](docs/api-contract.md) · [Domain package](packages/carrysync-domain/README.md) · [Offline behaviour](docs/offline-pwa.md) · [Deployment](docs/https-deployment.md) · [Two-phone checklist](docs/phone-acceptance.md) · [Validation record](docs/validation.md)

The site root, [sayedrisat.github.io/carrysync-kit](https://sayedrisat.github.io/carrysync-kit/), is the engineering test page for the camera and storage packages, not a third app.

## Team and license

Sayed Risat (SDK, storage, offline, integration) and Saumya Chaudhary (frontend).

[MIT](LICENSE). The packages are private workspace packages and are not published to npm. Bundled fonts use the SIL Open Font License. The QR decoder and Dexie use Apache-2.0.
