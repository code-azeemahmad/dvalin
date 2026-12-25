import { describe, it, expect } from 'vitest';
import { findMatches, getCaret, replaceAllMatches } from '@/features/editor/textSearch';

describe('text search', () => {
  it('finds plain text, not patterns, and can match case', () => {
    expect(findMatches('a.c abc A.C', 'a.c', false)).toEqual([{ start: 0, end: 3 }, { start: 8, end: 11 }]);
    expect(findMatches('a.c abc A.C', 'a.c', true)).toHaveLength(1);
    expect(findMatches('abc', '', false)).toEqual([]);
  });
  it('keeps positions right next to letters whose lower case is longer', () =>
    expect(findMatches('İİ x', 'x', false)).toEqual([{ start: 3, end: 4 }]));
  it('replaces with the literal text', () => expect(replaceAllMatches('a b a', 'a', '$&$1', true)).toBe('$&$1 b $&$1'));
  it('reports the caret position', () => {
    expect(getCaret('ab\ncd', 0)).toEqual({ line: 1, column: 1 });
    expect(getCaret('ab\ncd', 4)).toEqual({ line: 2, column: 2 });
  });
});
