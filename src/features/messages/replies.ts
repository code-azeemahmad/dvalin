import type { ReplyOption, ReplyRound, SmallTalk } from './types';

const HELLO = /^\s*(hi|hello|hey|salam|good (morning|afternoon|evening))\b/i;
const THANKS = /\bthank(s| you)?\b/i;

/** Punctuation and capitals do not matter when a suggestion is typed by hand. */
const simplify = (text: string): string => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function findOption(round: ReplyRound | undefined, text: string): ReplyOption | undefined {
  const typed = simplify(text);
  return typed ? round?.find((option) => simplify(option.text) === typed) : undefined;
}

/** `earlierMessages` moves through the answers, so the same one is not given twice in a row. */
export function makeSmallTalk({ hello, thanks, question, other }: SmallTalk): (text: string, earlierMessages: number) => string {
  return (text, earlierMessages) => {
    if (THANKS.test(text)) return thanks;
    if (text.includes('?')) return question;
    if (HELLO.test(text)) return hello;
    return other[earlierMessages % other.length];
  };
}
