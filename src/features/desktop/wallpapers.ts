export interface Wallpaper {
  name: string;
  url: string;
  bytes: number;
}

/** `file` is inside public/wallpapers. */
const FILES: readonly { name: string; file: string; bytes: number }[] = [
  { name: 'Dragon Tide', file: 'blue_dragon_wallpaper_1920x1080_v3.webp', bytes: 50560 },
  { name: 'Mithril', file: 'themes/mithril.svg', bytes: 132051 },
  { name: 'Ember Forge', file: 'themes/ember-forge.svg', bytes: 209851 },
  { name: 'Deepwood', file: 'themes/deepwood.svg', bytes: 129865 },
  { name: 'Amethyst Hall', file: 'themes/amethyst-hall.svg', bytes: 170625 },
  { name: 'Dvalin Dragon', file: 'blue_dragon_wallpaper_1920x1080_dvalin_v3.webp', bytes: 32736 },
  { name: 'Blue Dragon', file: 'blue_dragon_wallpaper_1920x1080_v4.webp', bytes: 36624 },
  { name: 'Kame House', file: 'kame-house-dragon.webp', bytes: 190350 },
  { name: 'Winter Mountain', file: 'winter-mountain.webp', bytes: 145478 },
  { name: 'Bomb Girl', file: 'Bomb Girl (1)(1).webp', bytes: 267020 },
  { name: 'Makima', file: 'makima.webp', bytes: 87828 },
  { name: 'Anime Sky', file: '04005cd9595918388985a8bf1cba433a.webp', bytes: 175650 },
  { name: 'Retro Sunset', file: 'd0eb505bfddcb621426c26200c269d59.webp', bytes: 93562 },
];

export const WALLPAPERS: readonly Wallpaper[] = FILES.map(({ name, file, bytes }) => ({ name, url: `/wallpapers/${encodeURI(file)}`, bytes }));

export const DEFAULT_WALLPAPER = WALLPAPERS[0].url;

/** Settings saved by earlier versions may hold the same address without its escapes. */
export function isSameWallpaper(a: string, b: string): boolean {
  try {
    return decodeURIComponent(a) === decodeURIComponent(b);
  } catch {
    return a === b;
  }
}
