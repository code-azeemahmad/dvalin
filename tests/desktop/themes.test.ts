import { readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getTheme, getThemeVariables, isThemeId, Palette, THEMES } from '@/features/desktop/themes';
import { isSameWallpaper, WALLPAPERS } from '@/features/desktop/wallpapers';

const MIN_CONTRAST = 4.5;
/** Text colour and the surface behind it, as the apps combine them. */
const TEXT_ON_SURFACE: readonly [keyof Palette, keyof Palette][] = [
  ['ice', 'abyss'], ['ice', 'deep'], ['ice', 'bar'],
  ['mist', 'abyss'], ['mist', 'deep'], ['mist', 'bar'],
  ['glow', 'abyss'], ['glow', 'deep'],
  ['accent', 'abyss'], ['accent', 'deep'], ['accent', 'bar'],
  ['ink', 'porcelain'], ['ink', 'accent'], ['ink', 'glow'],
];

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

describe('themes', () => {
  it.each(THEMES)('$name has readable text on every surface', ({ palette }) => {
    const tooWeak = TEXT_ON_SURFACE.filter(([text, surface]) => contrast(palette[text], palette[surface]) < MIN_CONTRAST);
    expect(tooWeak).toEqual([]);
    expect(contrast('#ffffff', palette.bar)).toBeGreaterThanOrEqual(MIN_CONTRAST);
  });

  it('highlights in white in the blue dragon theme', () => {
    expect(getTheme('dragon-tide').palette.accent).toBe('#ffffff');
  });

  it('gives every colour to the stylesheet as channels', () => {
    const variables = getThemeVariables(getTheme('dragon-tide')) as Record<string, string>;
    expect(variables['--abyss']).toBe('4 16 25');
    expect(Object.keys(variables)).toHaveLength(10);
  });

  it('recognizes only its own themes', () => {
    expect(THEMES.every(({ id }) => isThemeId(id))).toBe(true);
    expect(isThemeId('dark')).toBe(false);
    expect(isThemeId(undefined)).toBe(false);
  });
});

describe('wallpapers', () => {
  it.each(WALLPAPERS)('$name exists with the listed size', ({ url, bytes }) => {
    expect(statSync(`public${decodeURIComponent(url)}`).size).toBe(bytes);
  });

  it('draws theme wallpapers without scripts or outside files', () => {
    for (const { wallpaper } of THEMES.filter((theme) => theme.wallpaper.endsWith('.svg'))) {
      expect(readFileSync(`public${wallpaper}`, 'utf8')).not.toMatch(/<script|href|url\(/i);
    }
  });

  it('matches an address saved without escapes', () => {
    expect(isSameWallpaper('/wallpapers/Bomb Girl (1)(1).webp', '/wallpapers/Bomb%20Girl%20(1)(1).webp')).toBe(true);
    expect(isSameWallpaper('/a.webp', '/b.webp')).toBe(false);
    expect(isSameWallpaper('%', '/a%20b')).toBe(false);
  });
});
