import type { CSSProperties } from 'react';

export type ThemeId = 'dragon-tide' | 'mithril' | 'ember-forge' | 'deepwood' | 'amethyst-hall';

/** The colours of the whole desktop, from the darkest surface to the lightest text. */
export interface Palette {
  abyss: string;
  deep: string;
  bar: string;
  line: string;
  glow: string;
  mist: string;
  ice: string;
  porcelain: string;
  ink: string;
  accent: string;
}

export interface Theme {
  id: ThemeId;
  name: string;
  description: string;
  wallpaper: string;
  palette: Palette;
}

export const DEFAULT_THEME_ID: ThemeId = 'dragon-tide';

export const THEMES: readonly Theme[] = [
  {
    id: 'dragon-tide',
    name: 'Dragon Tide',
    description: 'Deep sea teal and a sleeping dragon',
    wallpaper: '/wallpapers/blue_dragon_wallpaper_1920x1080_v3.webp',
    palette: {
      abyss: '#041019', deep: '#071c29', bar: '#0b3349', line: '#1d5570', glow: '#43b3cf',
      mist: '#93bdca', ice: '#d3f1f7', porcelain: '#e8eee4', ink: '#15202b', accent: '#ffd75e',
    },
  },
  {
    id: 'mithril',
    name: 'Mithril',
    description: 'Moonlit snow over silver-blue peaks',
    wallpaper: '/wallpapers/themes/mithril.svg',
    palette: {
      abyss: '#0a0f1c', deep: '#131b2e', bar: '#24314f', line: '#435681', glow: '#8fb6f7',
      mist: '#a9b8d6', ice: '#e4ecfb', porcelain: '#edf0f5', ink: '#161d2e', accent: '#f4e7b0',
    },
  },
  {
    id: 'ember-forge',
    name: 'Ember Forge',
    description: 'Charcoal, copper and a river of fire',
    wallpaper: '/wallpapers/themes/ember-forge.svg',
    palette: {
      abyss: '#130c0a', deep: '#201512', bar: '#3d251c', line: '#754632', glow: '#f38d52',
      mist: '#cfac9b', ice: '#fae8dd', porcelain: '#f2e9df', ink: '#271913', accent: '#ffc64f',
    },
  },
  {
    id: 'deepwood',
    name: 'Deepwood',
    description: 'Moss, tall pines and one lit window',
    wallpaper: '/wallpapers/themes/deepwood.svg',
    palette: {
      abyss: '#07130d', deep: '#0e2218', bar: '#1a3d2b', line: '#36684d', glow: '#79cd98',
      mist: '#9fc1aa', ice: '#dff4e4', porcelain: '#ebeedd', ink: '#15251b', accent: '#ecd470',
    },
  },
  {
    id: 'amethyst-hall',
    name: 'Amethyst Hall',
    description: 'Violet crystal under a rose light',
    wallpaper: '/wallpapers/themes/amethyst-hall.svg',
    palette: {
      abyss: '#120b1c', deep: '#1f1330', bar: '#392257', line: '#653f90', glow: '#c993f4',
      mist: '#c0abd5', ice: '#f1e5fc', porcelain: '#f0eaf0', ink: '#241632', accent: '#ffa6c5',
    },
  },
];

export const isThemeId = (value: unknown): value is ThemeId => THEMES.some(({ id }) => id === value);

export const getTheme = (id: ThemeId): Theme => THEMES.find((theme) => theme.id === id) ?? THEMES[0];

const toChannels = (hex: string): string =>
  [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16)).join(' ');

/** CSS variables read by the Tailwind colours. Set on an element, they recolour everything inside it. */
export function getThemeVariables({ palette }: Theme): CSSProperties {
  return Object.fromEntries(Object.entries(palette).map(([name, hex]) => [`--${name}`, toChannels(hex)])) as CSSProperties;
}
