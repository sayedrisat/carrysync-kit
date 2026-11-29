import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Dexie } from 'dexie';
import { openDb } from '@carrysync/indexeddb';
import { IndexedDbAnswerKeyStore, openAnswerKeyDb, openFieldLedger, openQuizRelay, requestPersistentStorage } from '../src/indexeddb.js';
import { prepareQuiz } from '../src/quiz-relay/index.js';

const names: string[] = [];
const fresh = (label: string) => { const name = `carrysync-domain-${label}-${crypto.randomUUID()}`; names.push(name); return name; };
afterEach(async () => { for (const name of names.splice(0)) await Dexie.delete(name); });

const draft = { title: 'Capitals', questions: [{ prompt: 'Capital of Bangladesh?', options: ['Dhaka', 'Chattogram'], correctOptionIndex: 0 }] };

describe('IndexedDbAnswerKeyStore', () => {
  it('persists keys across reopen, is idempotent and rejects different keys', async () => {
    const name = fresh('keys');
    const { answerKey } = prepareQuiz(draft);
    const store = new IndexedDbAnswerKeyStore(openAnswerKeyDb(name));
    await store.save(answerKey);
    await store.save(structuredClone(answerKey));
    await expect(store.save({ ...answerKey, questions: [{ questionId: 'q1', correctOptionIndex: 1 }] })).rejects.toMatchObject({ code: 'ANSWER_KEY_CONFLICT' });
    store.db.close();
    const reopened = new IndexedDbAnswerKeyStore(openAnswerKeyDb(name));
    expect(await reopened.get(answerKey.quizId)).toEqual(answerKey);
    expect(await reopened.list()).toEqual([answerKey]);
    await reopened.delete(answerKey.quizId);
    expect(await reopened.get(answerKey.quizId)).toBeUndefined();
    reopened.db.close();
  });

  it('fails closed on corrupt or mismatched rows without exposing them', async () => {
    const db = openAnswerKeyDb(fresh('corrupt'));
    const store = new IndexedDbAnswerKeyStore(db);
    const { answerKey } = prepareQuiz(draft);
    await db.answerKeys.put({ quizId: answerKey.quizId, key: { ...answerKey, questions: 'tampered' } as never });
    await expect(store.get(answerKey.quizId)).rejects.toMatchObject({ code: 'KEY_STORE_FAILED', message: expect.not.stringContaining('tampered') });
    await db.answerKeys.put({ quizId: 'other', key: answerKey });
    await expect(store.list()).rejects.toMatchObject({ code: 'KEY_STORE_FAILED' });
    await expect(store.save(answerKey)).rejects.toMatchObject({ code: 'KEY_STORE_FAILED' });
    db.close();
  });
});

describe('persistent bootstraps', () => {
  it('QuizRelay keeps answer keys out of the synchronized event database and survives reopen', async () => {
    const dbName = fresh('events');
    const answerKeyDbName = fresh('private');
    const first = await openQuizRelay({ dbName, answerKeyDbName });
    const { quiz } = await first.service.publishQuiz(draft);
    expect((await first.service.getResults(quiz.quizId)).counted).toEqual([]);
    first.close();

    const raw = openDb(dbName);
    const rows = await raw.events.toArray();
    expect(rows).toHaveLength(1);
    expect(JSON.stringify(rows)).not.toMatch(/correct|answerKey/i);
    expect(raw.tables.map((table) => table.name).sort()).toEqual(['events', 'identity']);
    raw.close();

    const second = await openQuizRelay({ dbName, answerKeyDbName });
    expect(second.deviceId).toBe(first.deviceId);
    expect((await second.service.listQuizzes())[0]).toMatchObject({ quizId: quiz.quizId, hasAnswerKey: true });
    expect(await second.answerKeys.get(quiz.quizId)).toMatchObject({ questions: [{ questionId: 'q1', correctOptionIndex: 0 }] });
    second.close();

    // Same event store, but a device without the private DB cannot grade.
    const other = await openQuizRelay({ dbName, answerKeyDbName: fresh('empty') });
    await expect(other.service.getResults(quiz.quizId)).rejects.toMatchObject({ code: 'ANSWER_KEY_MISSING' });
    other.close();
  });

  it('FieldLedger persists movements and isolates them from QuizRelay in a shared database', async () => {
    const dbName = fresh('shared');
    const ledger = await openFieldLedger({ dbName, inventory: { lowStockThreshold: 1 } });
    await ledger.service.recordMovement({ productId: 'Rice', direction: 'in', quantity: 3 });
    ledger.close();
    const reopened = await openFieldLedger({ dbName });
    expect((await reopened.service.getInventory()).products).toMatchObject([{ productKey: 'rice', balance: 3 }]);
    const quiz = await openQuizRelay({ dbName, answerKeyDbName: fresh('k') });
    expect(quiz.deviceId).toBe(reopened.deviceId);
    expect(await quiz.service.listQuizzes()).toEqual([]);
    reopened.close();
    quiz.close();
  });
});

describe('requestPersistentStorage', () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  const stubStorage = (storage: unknown) => vi.stubGlobal('navigator', { storage });

  it('requests persistence once and reports the browser decision', async () => {
    const persist = vi.fn(async () => true);
    stubStorage({ persisted: async () => false, persist });
    await expect(requestPersistentStorage()).resolves.toBe(true);
    expect(persist).toHaveBeenCalledTimes(1);
  });

  it('does not re-request when storage is already persistent', async () => {
    const persist = vi.fn(async () => true);
    stubStorage({ persisted: async () => true, persist });
    await expect(requestPersistentStorage()).resolves.toBe(true);
    expect(persist).not.toHaveBeenCalled();
  });

  it('resolves false when unsupported, denied or failing, and never throws', async () => {
    stubStorage(undefined);
    await expect(requestPersistentStorage()).resolves.toBe(false);
    stubStorage({ persisted: async () => false, persist: async () => false });
    await expect(requestPersistentStorage()).resolves.toBe(false);
    stubStorage({ persisted: async () => { throw new Error('denied'); }, persist: async () => true });
    await expect(requestPersistentStorage()).resolves.toBe(false);
  });

  it('is started by both persistent bootstraps without blocking them', async () => {
    const pending: ((value: boolean) => void)[] = [];
    stubStorage({ persisted: async () => false, persist: () => new Promise<boolean>((resolve) => { pending.push(resolve); }) });
    const ledger = await openFieldLedger({ dbName: fresh('persist-fl') });
    const quiz = await openQuizRelay({ dbName: fresh('persist-qr'), answerKeyDbName: fresh('persist-keys') });
    // Both runtimes were returned while their persist() requests were still pending.
    await vi.waitFor(() => expect(pending).toHaveLength(2));
    for (const resolve of pending) resolve(true);
    await expect(ledger.persistentStorage).resolves.toBe(true);
    await expect(quiz.persistentStorage).resolves.toBe(true);
    ledger.close();
    quiz.close();
  });
});
