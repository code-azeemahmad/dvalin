import { playSound } from '@/features/sound/systemSounds';
import { CONVERSATIONS } from './conversations';
import { findOption } from './replies';
import type { ChatMessage, ChatState, ContactId, Conversation, MessagesSnapshot, SeedMessage } from './types';

export const MESSAGES_KEY = 'webos_messages_v1';
/** How long someone types before an answer appears */
export const ANSWER_MS = 1600;
export const MAX_MESSAGE_LENGTH = 500;

type AddedMessage = Pick<ChatMessage, 'isMine' | 'text' | 'sentAt'>;

/** What happened in a conversation after its seeded messages. */
interface Progress {
  added: readonly AddedMessage[];
  /** Answers still being typed */
  pending: readonly string[];
  round: number;
  isUnread: boolean;
}

interface Stored {
  startedAt: number;
  progress: Readonly<Record<string, Progress>>;
}

export type MessageStore = ReturnType<typeof createMessageStore>;

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/** Also refuses numbers a date cannot hold */
const isTime = (value: unknown): value is number => typeof value === 'number' && !Number.isNaN(new Date(value).getTime());

function isAddedMessage(value: unknown): value is AddedMessage {
  return isObject(value) && typeof value.isMine === 'boolean' && typeof value.text === 'string' && isTime(value.sentAt);
}

function readProgress(value: unknown, startsUnread: boolean): Progress {
  if (!isObject(value)) return { added: [], pending: [], round: 0, isUnread: startsUnread };
  const { added, pending, round, isUnread } = value;
  return {
    added: Array.isArray(added) ? added.filter(isAddedMessage) : [],
    pending: Array.isArray(pending) ? pending.filter((text): text is string => typeof text === 'string') : [],
    round: typeof round === 'number' && Number.isInteger(round) && round >= 0 ? round : 0,
    isUnread: typeof isUnread === 'boolean' ? isUnread : startsUnread,
  };
}

function readStored(conversations: readonly Conversation[], storage: Pick<Storage, 'getItem'>): Stored {
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(storage.getItem(MESSAGES_KEY) ?? 'null');
  } catch {
    // Unreadable storage: start with the seeded conversations
  }
  const { startedAt, progress } = isObject(parsed) ? parsed : { startedAt: null, progress: null };
  const stored = isObject(progress) ? progress : {};
  return {
    startedAt: isTime(startedAt) ? startedAt : Date.now(),
    progress: Object.fromEntries(conversations.map(({ id, startsUnread }) => [id, readProgress(stored[id], startsUnread)])),
  };
}

function getSeedTime({ daysAgo, time = '12:00' }: SeedMessage, startedAt: number): number {
  if (daysAgo === 0) return startedAt;
  const [hours, minutes] = time.split(':').map(Number);
  const date = new Date(startedAt);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - daysAgo, hours, minutes).getTime();
}

function toChat(conversation: Conversation, { startedAt, progress }: Stored): ChatState {
  const { id, name, address, rounds } = conversation;
  const { added, pending, round, isUnread } = progress[id];
  const seeded = conversation.messages.map((message) => ({ isMine: message.isMine, text: message.text, sentAt: getSeedTime(message, startedAt) }));
  const isTyping = pending.length > 0;
  return {
    id,
    name,
    address,
    messages: [...seeded, ...added].map((message, index) => ({ ...message, id: `${id}-${index}` })),
    suggestions: isTyping ? [] : (rounds[round] ?? []).map(({ text }) => text),
    isTyping,
    isUnread,
  };
}

const getLastTime = ({ messages }: ChatState): number => messages[messages.length - 1]?.sentAt ?? 0;

/** Keeps the conversations in this browser. Answers arrive here, so they also come while Messages is closed. */
export function createMessageStore(conversations: readonly Conversation[], storage: Pick<Storage, 'getItem' | 'setItem'>) {
  const listeners = new Set<() => void>();
  const timers = new Map<ContactId, ReturnType<typeof setTimeout>>();

  const toSnapshot = (next: Stored, isSaved: boolean): MessagesSnapshot => {
    const chats = conversations.map((conversation) => toChat(conversation, next)).sort((a, b) => getLastTime(b) - getLastTime(a));
    return { chats, unreadCount: chats.filter(({ isUnread }) => isUnread).length, isSaved };
  };

  const write = (next: Stored): boolean => {
    try {
      storage.setItem(MESSAGES_KEY, JSON.stringify(next));
      return true;
    } catch {
      return false; // Full or blocked; Messages tells the user
    }
  };

  /** Answers that were being typed when the page was closed have arrived in the meantime. */
  const deliverAll = (loaded: Stored): Stored => ({
    ...loaded,
    progress: Object.fromEntries(
      Object.entries(loaded.progress).map(([id, chat]) => {
        if (chat.pending.length === 0) return [id, chat];
        const arrived = chat.pending.map((text) => ({ isMine: false, text, sentAt: Date.now() }));
        return [id, { ...chat, added: [...chat.added, ...arrived], pending: [], isUnread: true }];
      })
    ),
  });

  let stored = deliverAll(readStored(conversations, storage));
  let snapshot = toSnapshot(stored, write(stored));

  const publish = (next: Stored, isSaved: boolean): void => {
    stored = next;
    snapshot = toSnapshot(next, isSaved);
    listeners.forEach((listener) => listener());
  };

  const change = (id: ContactId, changes: Partial<Progress>): void => {
    const next = { ...stored, progress: { ...stored.progress, [id]: { ...stored.progress[id], ...changes } } };
    publish(next, write(next));
  };

  const scheduleAnswer = (id: ContactId): void => {
    if (timers.has(id)) return;
    const timer = setTimeout(() => {
      timers.delete(id);
      const { added, pending } = stored.progress[id];
      const [text, ...rest] = pending;
      if (text === undefined) return; // Another tab delivered it
      change(id, { added: [...added, { isMine: false, text, sentAt: Date.now() }], pending: rest, isUnread: true });
      playSound('received');
      if (rest.length > 0) scheduleAnswer(id);
    }, ANSWER_MS);
    timers.set(id, timer);
  };

  const handleStorage = (event: StorageEvent): void => {
    if (event.key === MESSAGES_KEY || event.key === null) publish(readStored(conversations, storage), true);
  };

  return {
    getSnapshot: (): MessagesSnapshot => snapshot,

    subscribe(listener: () => void): () => void {
      if (listeners.size === 0) window.addEventListener('storage', handleStorage);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) window.removeEventListener('storage', handleStorage);
      };
    },

    markRead(id: ContactId): void {
      if (stored.progress[id].isUnread) change(id, { isUnread: false });
    },

    /** Sends a suggestion or any other text; the answer follows by itself. */
    send(id: ContactId, message: string): void {
      const text = message.trim().slice(0, MAX_MESSAGE_LENGTH);
      const conversation = conversations.find((candidate) => candidate.id === id);
      if (!text || !conversation) return;
      const { added, pending, round } = stored.progress[id];
      const option = pending.length === 0 ? findOption(conversation.rounds[round], text) : undefined;
      const answers = option?.answers ?? [conversation.answer(text, added.filter(({ isMine }) => isMine).length)];
      change(id, {
        added: [...added, { isMine: true, text, sentAt: Date.now() }],
        pending: [...pending, ...answers],
        round: option ? round + 1 : round,
        isUnread: false,
      });
      playSound('sent');
      scheduleAnswer(id);
    },
  };
}

let sharedStore: MessageStore | null = null;

/** The dock and the Messages window show the same conversations. */
export function getMessageStore(): MessageStore {
  sharedStore ??= createMessageStore(CONVERSATIONS, window.localStorage);
  return sharedStore;
}
