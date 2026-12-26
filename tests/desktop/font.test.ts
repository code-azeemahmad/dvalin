import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const SOURCES = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((path) => path.endsWith('.tsx'));

describe('the font of the OS', () => {
  it('is the same everywhere: the page sets it, and no component chooses another', () => {
    const body = /^body \{[^}]*\}/m.exec(readFileSync('src/styles/index.css', 'utf8'))?.[0];
    expect(body).toContain("font-family: theme('fontFamily.mono')");
    expect(SOURCES.length).toBeGreaterThan(0);
    expect(SOURCES.filter((path) => /\bfont-(sans|serif)\b/.test(readFileSync(`src/${path}`, 'utf8')))).toEqual([]);
  });
});
