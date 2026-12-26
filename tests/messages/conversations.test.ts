import { describe, expect, it } from 'vitest';
import { PORTRAITS } from '@/components/applications/messages/portraits';
import { CONVERSATIONS } from '@/features/messages/conversations';
import { formatDate, formatDay, formatTime, getLastRead, groupMessages } from '@/features/messages/formatTime';
import { findOption, makeSmallTalk } from '@/features/messages/replies';

const PORTRAIT_SIZE = 24;

describe('seeded conversations', () => {
  it('has six different people', () => {
    expect(new Set(CONVERSATIONS.map(({ id }) => id)).size).toBe(6);
    expect(new Set(CONVERSATIONS.map(({ name }) => name)).size).toBe(6);
  });

  it.each(CONVERSATIONS.map((conversation) => [conversation.name, conversation] as const))('%s has a full story', (_, { id, address, messages, rounds, answer }) => {
    expect(address.includes('@') ? address.endsWith('.example') : id === 'durin').toBe(true);
    expect(messages.length).toBeGreaterThanOrEqual(6);
    expect(messages[messages.length - 1].isMine).toBe(false);
    for (const { text, daysAgo, time } of messages) {
      expect(text.trim()).not.toBe('');
      expect(daysAgo === 0 || /^([01]\d|2[0-3]):[0-5]\d$/.test(time ?? '')).toBe(true);
    }
    expect(rounds.length).toBeGreaterThanOrEqual(2);
    for (const round of rounds) {
      expect(new Set(round.map(({ text }) => text)).size).toBe(2);
      for (const { answers } of round) expect(answers.length).toBeGreaterThan(0);
    }
    for (const text of ['hello', 'thanks', 'why?', 'something']) expect(answer(text, 7)).toBeTruthy();
  });

  it.each(CONVERSATIONS.map(({ id }) => id))('%s has a complete portrait', (id) => {
    const { rows, colors } = PORTRAITS[id];
    expect(rows).toHaveLength(PORTRAIT_SIZE);
    for (const row of rows) {
      expect(row).toHaveLength(PORTRAIT_SIZE);
      for (const pixel of row) expect(pixel === '.' || pixel in colors).toBe(true);
    }
  });
});

describe('replies', () => {
  it('finds a suggestion whatever its capitals and punctuation', () => {
    const round = [{ text: "Walnut, like Dad's", answers: ['yes'] }];
    expect(findOption(round, 'walnut like dad’s!')).toBe(round[0]);
    expect(findOption(round, 'walnut')).toBeUndefined();
    expect(findOption(round, '?!')).toBeUndefined();
    expect(findOption(undefined, 'walnut')).toBeUndefined();
  });

  it('answers greetings, thanks, questions and the rest', () => {
    const answer = makeSmallTalk({ hello: 'H', thanks: 'T', question: 'Q', other: ['A', 'B'] });
    expect(['Hello there', 'thank you!', 'hi, how are you?', 'ok', 'nice'].map(answer)).toEqual(['H', 'T', 'Q', 'B', 'A']);
  });
});

describe('dates and groups', () => {
  const at = (hours: number, minutes: number): number => new Date(2026, 11, 26, hours, minutes).getTime();
  const message = (id: string, isMine: boolean, sentAt: number) => ({ id, isMine, sentAt, text: id });

  it('writes dates and times', () => {
    expect([formatDate(at(13, 9)), formatDay(at(13, 9)), formatTime(at(13, 9))]).toEqual(['12/26/26', 'Sat, Dec 26', '1:09 PM']);
  });

  it('starts a group for another person or after a pause', () => {
    const groups = groupMessages([message('a', false, at(9, 0)), message('b', false, at(9, 5)), message('c', true, at(9, 5)), message('d', true, at(9, 30))]);
    expect(groups.map(({ messages }) => messages.map(({ id }) => id))).toEqual([['a', 'b'], ['c'], ['d']]);
  });

  it('says when the last own message was read', () => {
    const mine = message('mine', true, at(9, 0));
    expect(getLastRead({ messages: [mine], isTyping: false })).toBeNull();
    expect(getLastRead({ messages: [mine], isTyping: true })).toEqual({ id: 'mine', readAt: at(9, 0) });
    expect(getLastRead({ messages: [mine, message('x', false, at(9, 9))], isTyping: false })).toEqual({ id: 'mine', readAt: at(9, 1) });
    expect(getLastRead({ messages: [], isTyping: false })).toBeNull();
  });
});
