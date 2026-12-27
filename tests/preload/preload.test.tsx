import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BootingScreen } from '@/components/retro/BootingScreen';
import { Wallpaper } from '@/components/desktop/Wallpaper';
import { SOCIAL_LINKS } from '@/components/retro/MySocialsModal';
import { DEFAULT_WALLPAPER, WALLPAPERS } from '@/features/desktop/wallpapers';
import { LONGEST_WAIT_MS, usePreload } from '@/features/preload/usePreload';
import { resolveAssetPath } from '@/utils/assetPath';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

class FakeImage {
  static all: FakeImage[] = [];
  src = '';
  onload: () => void = () => undefined;
  onerror: () => void = () => undefined;
  constructor() {
    FakeImage.all.push(this);
  }
}

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
  vi.useFakeTimers();
  FakeImage.all = [];
  vi.stubGlobal('Image', FakeImage);
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
const wait = (ms: number): void => act(() => { vi.advanceTimersByTime(ms); });

describe('loading the pictures', () => {
  const Probe = ({ wallpaper }: { wallpaper: string }) => {
    const { loaded, isReady } = usePreload(wallpaper);
    return <output>{`${loaded.toFixed(2)} ${isReady}`}</output>;
  };

  // In one test: pictures that have loaded are remembered
  it('takes the current wallpaper first, waits no longer than the limit, and gets by without a missing picture', async () => {
    const chosen = WALLPAPERS[3].url;
    act(() => root.render(<Probe wallpaper={chosen} />));
    expect(FakeImage.all.map(({ src }) => src)).toEqual([resolveAssetPath(chosen)]);
    expect(container.textContent).toBe('0.00 false');

    await act(async () => FakeImage.all[0].onload());
    const urls = FakeImage.all.map(({ src }) => src);
    expect(new Set(urls)).toEqual(new Set([...WALLPAPERS.map(({ url }) => resolveAssetPath(url)), ...SOCIAL_LINKS.map(({ iconSrc }) => iconSrc)]));
    expect(urls).toHaveLength(WALLPAPERS.length + SOCIAL_LINKS.length);
    expect(container.textContent).toMatch(/^0\.0[1-9] false$/);

    wait(LONGEST_WAIT_MS);
    expect(container.textContent).toBe('1.00 true');

    // The next start finds what is still loading, and asks only for what failed
    act(() => root.render(<Probe key="again" wallpaper={DEFAULT_WALLPAPER} />));
    await act(async () => FakeImage.all.slice(1).forEach((image, i) => (i === 0 ? image.onerror() : image.onload())));
    expect(container.textContent).toMatch(/false$/);
    expect(FakeImage.all).toHaveLength(urls.length + 1);
    await act(async () => FakeImage.all[urls.length].onerror());
    expect(container.textContent).toBe('1.00 true');
  });
});

describe('the boot screen', () => {
  const percent = (): number => Number(container.querySelector('[role="progressbar"]')!.getAttribute('aria-valuenow'));

  it('shows what has loaded, moves in small steps, and ends when all is here', () => {
    const onComplete = vi.fn();
    const render = (loaded: number): void => act(() => root.render(<BootingScreen loaded={loaded} onComplete={onComplete} />));
    render(0.4);
    wait(20_000);
    expect(percent()).toBe(40);
    expect(onComplete).not.toHaveBeenCalled();

    render(1);
    const steps: number[] = [];
    for (let i = 0; i < 60; i += 1) {
      const before = percent();
      wait(50);
      steps.push(percent() - before);
    }
    expect(percent()).toBe(100);
    expect(Math.min(...steps)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...steps)).toBeLessThanOrEqual(12);
    wait(500);
    expect(onComplete).toHaveBeenCalled();
  });

  it('gives time to read the notice when everything loads at once', () => {
    act(() => root.render(<BootingScreen loaded={1} onComplete={() => undefined} />));
    wait(1000);
    expect(percent()).toBeLessThan(50);
  });
});

describe('the wallpaper', () => {
  const show = (url: string): void => act(() => root.render(<Wallpaper url={url} isBlurred={false} />));
  const images = (): HTMLImageElement[] => Array.from(container.querySelectorAll('img'));
  const finish = (image: HTMLImageElement, type = 'load'): Promise<void> => act(async () => { image.dispatchEvent(new Event(type)); });
  const sources = (): (string | null)[] => images().map((image) => image.getAttribute('src'));

  it('keeps the old one until the new one is ready, then fades and removes the old', async () => {
    show('a.webp');
    await finish(images()[0]);
    show('b.webp');
    expect(images().map(({ className }) => className.includes('opacity-100'))).toEqual([true, false]);
    await finish(images()[1]);
    expect(images().map(({ className }) => className.includes('opacity-100'))).toEqual([true, true]);
    wait(500);
    expect(sources()).toEqual([resolveAssetPath('b.webp')]);
  });

  it('gives up one that is still loading when another is chosen', async () => {
    show('a.webp');
    await finish(images()[0]);
    show('b.webp');
    show('c.webp');
    expect(sources()).toEqual([resolveAssetPath('a.webp'), resolveAssetPath('c.webp')]);
    show('a.webp');
    expect(sources()).toEqual([resolveAssetPath('a.webp')]);
  });

  it('keeps the old one when the new one is missing', async () => {
    show('a.webp');
    await finish(images()[0]);
    show('missing.webp');
    await finish(images()[1], 'error');
    expect(sources()).toEqual([resolveAssetPath('a.webp')]);
  });
});
