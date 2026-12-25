import { describe, expect, it } from 'vitest';
import { cleanWords, DEFAULT_WORDS, layOutWords, MAX_LETTERS } from '@/features/claude/letters';

describe('cleanWords', () => {
  it('keeps only what can be built', () => {
    expect(cleanWords('  hi,  wörld 🦀 7!')).toBe('HI, WRLD 7!');
    expect(cleanWords('a'.repeat(50))).toHaveLength(MAX_LETTERS);
  });
});

describe('layOutWords', () => {
  it.each([
    [DEFAULT_WORDS, 576, 280],
    ['A', 200, 300],
    ['WWWWWWWWWWWWWWWW', 300, 200],
    ['A B C D E F G H', 1400, 700],
    ["0123456789!?.,'-", 500, 300],
  ])('fits %s in %i by %i', (text, width, height) => {
    const { brick, places } = layOutWords(text, width, height);
    expect(brick).toBeGreaterThan(0);
    expect(places.every(({ x, y }) => x >= 0 && y >= 0 && x + brick <= width + 0.01 && y + brick <= height + 0.01)).toBe(true);
    expect(new Set(places.map(({ key }) => key)).size).toBe(places.length);
    expect(new Set(places.map(({ letter }) => letter)).size).toBe(text.replace(/ /g, '').length);
  });

  it('puts CLAUDE above CODE', () => {
    const { places } = layOutWords(DEFAULT_WORDS, 576, 280);
    const top = (letter: number): number => Math.min(...places.filter((place) => place.letter === letter).map(({ y }) => y));
    expect(top(5)).toBe(0);
    expect(top(6)).toBeGreaterThan(0);
  });

  it('keeps the bricks of earlier letters when more is typed', () => {
    const before = layOutWords('HE', 500, 300).places.map(({ key }) => key);
    const after = new Set(layOutWords('HEY', 500, 300).places.map(({ key }) => key));
    expect(before.every((key) => after.has(key))).toBe(true);
  });

  it('has nothing to build without words or space', () => {
    expect(layOutWords(' ', 500, 300).places).toEqual([]);
    expect(layOutWords('A', 0, 0).places).toEqual([]);
  });
});
