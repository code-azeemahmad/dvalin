import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useSettings } from '@/features/settings/useSettings';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const KEY = 'webos_settings_v1';
const DRAGON = '/wallpapers/blue_dragon_wallpaper_1920x1080_v3.webp';

let hook: ReturnType<typeof useSettings>;
let root: Root;

function Consumer() {
  hook = useSettings();
  return null;
}

function open(stored?: Record<string, unknown>): void {
  if (stored) window.localStorage.setItem(KEY, JSON.stringify(stored));
  root = createRoot(document.createElement('div'));
  act(() => root.render(<Consumer />));
}

const readStored = (): Record<string, unknown> => JSON.parse(window.localStorage.getItem(KEY) ?? '{}');

describe('useSettings', () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => act(() => root.unmount()));

  it('starts with the Dragon Tide theme at 100%', () => {
    open();
    expect(hook.settings).toMatchObject({ theme: 'dragon-tide', wallpaper: DRAGON, displayScale: 1 });
  });

  it('changes the wallpaper along with the theme, and keeps both', () => {
    open();
    act(() => hook.setTheme('deepwood'));
    expect(hook.settings).toMatchObject({ theme: 'deepwood', wallpaper: '/wallpapers/themes/deepwood.svg' });
    act(() => hook.setWallpaper('/wallpapers/makima.webp'));
    expect(hook.settings).toMatchObject({ theme: 'deepwood', wallpaper: '/wallpapers/makima.webp' });
    expect(readStored()).toMatchObject({ theme: 'deepwood', wallpaper: '/wallpapers/makima.webp' });
  });

  it.each([
    { case: 'a scale nobody chose', stored: { displayScale: 1.2 }, expected: 1 },
    { case: 'a chosen 120%', stored: { displayScale: 1.2, _customScaleSet: true }, expected: 1.2 },
    { case: 'a chosen 125%, which is gone', stored: { displayScale: 1.25, _customScaleSet: true }, expected: 1.2 },
    { case: 'an unreadable scale', stored: { displayScale: 'big', _customScaleSet: true }, expected: 1 },
  ])('opens $case at $expected', ({ stored, expected }) => {
    open(stored);
    expect(hook.settings.displayScale).toBe(expected);
  });

  it.each(['slate-mesh', 'deep-cosmos', 'cyber-terminal', 'aurora-borealis', '', 5])('replaces the old theme background %s', (wallpaper) => {
    open({ theme: 'midnight', wallpaper });
    expect(hook.settings).toMatchObject({ theme: 'dragon-tide', wallpaper: DRAGON });
  });

  it('keeps a wallpaper that was chosen before themes existed', () => {
    open({ theme: 'dark', wallpaper: '/wallpapers/makima.webp', volume: 30 });
    expect(hook.settings).toMatchObject({ theme: 'dragon-tide', wallpaper: '/wallpapers/makima.webp', volume: 30 });
  });

  it('goes back to the defaults', () => {
    open();
    act(() => {
      hook.setTheme('mithril');
      hook.setDisplayScale(1.1);
      hook.resetSettings();
    });
    expect(hook.settings).toMatchObject({ theme: 'dragon-tide', wallpaper: DRAGON, displayScale: 1 });
  });
});
