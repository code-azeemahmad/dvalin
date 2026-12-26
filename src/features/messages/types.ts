export type ContactId = 'durin' | 'runa' | 'halvard' | 'pip' | 'imani' | 'noor';

export interface ReplyOption {
  text: string;
  answers: readonly string[];
}

/** The suggestions offered at one point of a story. Every choice leads to the next round. */
export type ReplyRound = readonly ReplyOption[];

/** Short answers to something the story did not expect. */
export interface SmallTalk {
  hello: string;
  thanks: string;
  question: string;
  other: readonly string[];
}

export interface SeedMessage {
  isMine: boolean;
  text: string;
  /** Before the first visit, so the conversations always look recent. 0 is the moment of that visit. */
  daysAgo: number;
  /** "18:05"; not used when `daysAgo` is 0 */
  time?: string;
}

export interface Conversation {
  id: ContactId;
  name: string;
  address: string;
  startsUnread: boolean;
  messages: readonly SeedMessage[];
  rounds: readonly ReplyRound[];
  /** Answers a message that is not one of the suggestions. */
  answer: (text: string, earlierMessages: number) => string;
}

export interface ChatMessage {
  id: string;
  isMine: boolean;
  text: string;
  /** Milliseconds since 1970 */
  sentAt: number;
}

export interface ChatState {
  id: ContactId;
  name: string;
  address: string;
  messages: readonly ChatMessage[];
  suggestions: readonly string[];
  isTyping: boolean;
  isUnread: boolean;
}

export interface MessagesSnapshot {
  /** Newest first */
  chats: readonly ChatState[];
  unreadCount: number;
  /** False when the browser refused to store the last change. */
  isSaved: boolean;
}
