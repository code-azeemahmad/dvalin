export interface TextRange {
  start: number;
  end: number;
}

function toPattern(query: string, matchCase: boolean): RegExp {
  return new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), matchCase ? 'g' : 'gi');
}

export function findMatches(text: string, query: string, matchCase: boolean): TextRange[] {
  if (!query) return [];
  return Array.from(text.matchAll(toPattern(query, matchCase)), ({ index, 0: found }) => ({
    start: index,
    end: index + found.length,
  }));
}

export function replaceAllMatches(text: string, query: string, replacement: string, matchCase: boolean): string {
  return query ? text.replace(toPattern(query, matchCase), () => replacement) : text;
}

export function getCaret(text: string, offset: number): { line: number; column: number } {
  const before = text.slice(0, offset);
  return { line: before.split('\n').length, column: offset - before.lastIndexOf('\n') };
}
