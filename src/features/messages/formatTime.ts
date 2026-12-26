import type { ChatMessage } from './types';

const LOCALE = 'en-US';
const MINUTE_MS = 60_000;
const GROUP_GAP_MS = 5 * MINUTE_MS;

const DATE = new Intl.DateTimeFormat(LOCALE, { month: 'numeric', day: 'numeric', year: '2-digit' });
const DAY = new Intl.DateTimeFormat(LOCALE, { weekday: 'short', month: 'short', day: 'numeric' });
const TIME = new Intl.DateTimeFormat(LOCALE, { hour: 'numeric', minute: '2-digit' });

/** "12/26/26" */
export const formatDate = (time: number): string => DATE.format(time);
/** "Sat, Dec 26" */
export const formatDay = (time: number): string => DAY.format(time);
/** "1:09 PM"; some browsers put a narrow space before PM */
export const formatTime = (time: number): string => TIME.format(time).replace(/\s/g, ' ');

export interface MessageGroup {
  id: string;
  isMine: boolean;
  sentAt: number;
  messages: readonly ChatMessage[];
}

/** Messages one person sent shortly after each other stand under one heading. */
export function groupMessages(messages: readonly ChatMessage[]): readonly MessageGroup[] {
  return messages.reduce<readonly MessageGroup[]>((groups, message) => {
    const group = groups[groups.length - 1];
    const last = group?.messages[group.messages.length - 1];
    if (group && last && group.isMine === message.isMine && message.sentAt - last.sentAt <= GROUP_GAP_MS) {
      return [...groups.slice(0, -1), { ...group, messages: [...group.messages, message] }];
    }
    return [...groups, { id: message.id, isMine: message.isMine, sentAt: message.sentAt, messages: [message] }];
  }, []);
}

/** When the user's last message was read, or null while it has not been. */
export function getLastRead({ messages, isTyping }: { messages: readonly ChatMessage[]; isTyping: boolean }): { id: string; readAt: number } | null {
  const index = messages.map(({ isMine }) => isMine).lastIndexOf(true);
  const mine = messages[index];
  if (!mine) return null;
  const answer = messages[index + 1];
  if (answer) return { id: mine.id, readAt: Math.min(answer.sentAt, mine.sentAt + MINUTE_MS) };
  return isTyping ? { id: mine.id, readAt: mine.sentAt } : null;
}
