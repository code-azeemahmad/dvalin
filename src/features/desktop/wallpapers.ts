import { THEMES } from './themes';

export interface Wallpaper {
  name: string;
  url: string;
  bytes: number;
}

const PHOTOS: readonly { name: string; file: string; bytes: number }[] = [
  { name: 'Dvalin Dragon', file: 'blue_dragon_wallpaper_1920x1080_dvalin_v3.webp', bytes: 32736 },
  { name: 'Blue Dragon', file: 'blue_dragon_wallpaper_1920x1080_v4.webp', bytes: 36624 },
  { name: 'Kame House', file: 'kame-house-dragon.webp', bytes: 190350 },
  { name: 'Winter Mountain', file: 'winter-mountain.webp', bytes: 145478 },
  { name: 'Bomb Girl', file: 'Bomb Girl (1)(1).webp', bytes: 267020 },
  { name: 'Makima', file: 'makima.webp', bytes: 87828 },
  { name: 'Anime Sky', file: '04005cd9595918388985a8bf1cba433a.webp', bytes: 175650 },
  { name: 'Retro Sunset', file: 'd0eb505bfddcb621426c26200c269d59.webp', bytes: 93562 },
];

const THEME_WALLPAPER_BYTES = [50560, 132051, 209851, 129865, 170625];

export const WALLPAPERS: readonly Wallpaper[] = [
  ...THEMES.map(({ name, wallpaper }, index) => ({ name, url: wallpaper, bytes: THEME_WALLPAPER_BYTES[index] })),
  ...PHOTOS.map(({ name, file, bytes }) => ({ name, url: `/wallpapers/${encodeURIComponent(file)}`, bytes })),
];

/** Settings saved by earlier versions may hold the same address without its escapes. */
export function isSameWallpaper(a: string, b: string): boolean {
  try {
    return decodeURIComponent(a) === decodeURIComponent(b);
  } catch {
    return a === b;
  }
}
