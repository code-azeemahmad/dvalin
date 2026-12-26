import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONVERSATIONS } from '@/features/messages/conversations';
import { ANSWER_MS, createMessageStore, MAX_MESSAGE_LENGTH, MESSAGES_KEY, type MessageStore } from '@/features/messages/messageStore';
import type { ChatState, ContactId } from '@/features/messages/types';

const NOW = new Date(2026, 11, 26, 13, 9).getTime();
const NOOR = CONVERSATIONS.find(({ id }) => id === 'noor')!;

function createStorage(initial?: string) {
  const values = new Map(initial === undefined ? [] : [[MESSAGES_KEY, initial]]);
  return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => void values.set(key, value) };
}
const chat = (store: MessageStore, id: ContactId): ChatState => store.getSnapshot().chats.find((candidate) => candidate.id === id)!;
const texts = (store: MessageStore, id: ContactId): string[] => chat(store, id).messages.map(({ text }) => text);

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});
afterEach(() => void vi.useRealTimers());

describe('message store', () => {
  it('starts with the seeded conversations, newest first', () => {
    const { chats, unreadCount, isSaved } = createMessageStore(CONVERSATIONS, createStorage()).getSnapshot();
    expect(chats.map(({ id }) => id)).toEqual(['durin', 'noor', 'runa', 'pip', 'halvard', 'imani']);
    expect(unreadCount).toBe(2);
    expect(isSaved).toBe(true);
    for (const { messages } of chats) {
      const times = messages.map(({ sentAt }) => sentAt);
      expect(times).toEqual([...times].sort((a, b) => a - b));
      expect(times[times.length - 1]).toBeLessThanOrEqual(NOW);
    }
  });

  it('answers a suggestion message by message and offers the next ones', () => {
    const store = createMessageStore(CONVERSATIONS, createStorage());
    const [option] = NOOR.rounds[0];
    store.send('noor', option.text);
    expect(chat(store, 'noor')).toMatchObject({ isTyping: true, suggestions: [], isUnread: false });
    vi.advanceTimersByTime(ANSWER_MS);
    expect(texts(store, 'noor').slice(-2)).toEqual([option.text, option.answers[0]]);
    expect(chat(store, 'noor').isTyping).toBe(true);
    vi.advanceTimersByTime(ANSWER_MS);
    expect(texts(store, 'noor').slice(-1)).toEqual([option.answers[1]]);
    expect(chat(store, 'noor')).toMatchObject({ isTyping: false, isUnread: true, suggestions: NOOR.rounds[1].map(({ text }) => text) });
    expect(store.getSnapshot().chats[0].id).toBe('noor');
  });

  it('a suggestion typed by hand counts; other text keeps the suggestions', () => {
    const store = createMessageStore(CONVERSATIONS, createStorage());
    store.send('noor', 'I had soup today');
    vi.runAllTimers();
    expect(chat(store, 'noor').suggestions).toEqual(NOOR.rounds[0].map(({ text }) => text));
    store.send('noor', '  lemon, it is HER day ');
    vi.runAllTimers();
    expect(chat(store, 'noor').suggestions).toEqual(NOOR.rounds[1].map(({ text }) => text));
  });

  it('answers everything sent while the other person types', () => {
    const store = createMessageStore(CONVERSATIONS, createStorage());
    const before = texts(store, 'pip').length;
    store.send('pip', 'one');
    store.send('pip', 'two');
    vi.runAllTimers();
    expect(texts(store, 'pip')).toHaveLength(before + 4);
  });

  it('ignores empty messages and shortens very long ones', () => {
    const store = createMessageStore(CONVERSATIONS, createStorage());
    const before = store.getSnapshot();
    store.send('pip', '   ');
    expect(store.getSnapshot()).toBe(before);
    store.send('pip', 'a'.repeat(MAX_MESSAGE_LENGTH + 50));
    expect(texts(store, 'pip').pop()).toHaveLength(MAX_MESSAGE_LENGTH);
  });

  it('keeps messages, times, progress and read marks after a reload', () => {
    const storage = createStorage();
    const store = createMessageStore(CONVERSATIONS, storage);
    store.markRead('durin');
    store.send('runa', 'Early train');
    vi.runAllTimers();
    store.markRead('runa');
    vi.setSystemTime(NOW + 3 * 86_400_000);
    expect(createMessageStore(CONVERSATIONS, storage).getSnapshot()).toEqual(store.getSnapshot());
  });

  it('delivers an answer that was being typed when the page closed', () => {
    const storage = createStorage();
    createMessageStore(CONVERSATIONS, storage).send('runa', 'Early train');
    const reopened = createMessageStore(CONVERSATIONS, storage);
    expect(texts(reopened, 'runa').slice(-2)).toEqual([...CONVERSATIONS.find(({ id }) => id === 'runa')!.rounds[0][0].answers]);
    expect(chat(reopened, 'runa')).toMatchObject({ isTyping: false, isUnread: true });
  });

  it('follows changes made in another tab without answering twice', () => {
    const storage = createStorage();
    const [first, second] = [createMessageStore(CONVERSATIONS, storage), createMessageStore(CONVERSATIONS, storage)];
    const stops = [first, second].map((store) => store.subscribe(() => undefined));
    const sync = () => window.dispatchEvent(new StorageEvent('storage', { key: MESSAGES_KEY }));
    first.send('pip', 'Hum');
    sync();
    expect(chat(second, 'pip').isTyping).toBe(true);
    vi.runAllTimers();
    sync();
    expect(texts(second, 'pip')).toEqual(texts(first, 'pip'));
    stops.forEach((stop) => stop());
  });

  it.each([
    'not json', 'null', '[]', '{"startedAt":1e99,"progress":7}',
    '{"progress":{"pip":{"added":[{"text":5},null],"pending":[3],"round":-1,"isUnread":"no"}}}',
  ])('starts afresh from damaged storage: %s', (value) => {
    const fresh = createMessageStore(CONVERSATIONS, createStorage()).getSnapshot();
    expect(createMessageStore(CONVERSATIONS, createStorage(value)).getSnapshot()).toEqual(fresh);
  });

  it('keeps working and says so when nothing can be stored', () => {
    const store = createMessageStore(CONVERSATIONS, { getItem: () => null, setItem: () => { throw new Error('full'); } });
    store.send('pip', 'Hum');
    vi.runAllTimers();
    expect(store.getSnapshot().isSaved).toBe(false);
    expect(texts(store, 'pip')).toContain('Hum');
  });
});
