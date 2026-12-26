import React, { useEffect, useState } from 'react';
import { Check, Maximize2, Minimize2 } from 'lucide-react';
import { DISPLAY_SCALES, useSettings } from '@/features/settings/useSettings';
import { isSameWallpaper, WALLPAPERS } from '@/features/desktop/wallpapers';
import { FOCUS_RING, PLAIN_BUTTON } from '@/components/shared/styles';
import { resolveAssetPath } from '@/utils/assetPath';
import { toggleFullscreen } from '@/utils/fullscreen';
import { Section } from './Section';

const Chosen: React.FC = () => (
  <span className="absolute right-1.5 top-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full border border-black bg-accent text-ink">
    <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
  </span>
);

const getCardClass = (isChosen: boolean): string =>
  `relative block w-full cursor-pointer overflow-hidden rounded-xl border-2 text-left ${FOCUS_RING} ${isChosen ? 'border-accent' : 'border-black hover:border-tide-glow'}`;

export const AppearanceSection: React.FC = () => {
  const { settings, setWallpaper, setDisplayScale } = useSettings();
  const [isFullscreen, setIsFullscreen] = useState<boolean>(Boolean(document.fullscreenElement));

  useEffect(() => {
    const update = (): void => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);

  return (
    <>
      <Section title="Wallpaper" note="The picture behind your desktop and the sign-in screen.">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-2.5">
          {WALLPAPERS.map(({ name, url }) => {
            const isChosen = isSameWallpaper(settings.wallpaper, url);
            return (
              <button key={url} type="button" aria-pressed={isChosen} onClick={() => setWallpaper(url)} className={getCardClass(isChosen)}>
                {isChosen && <Chosen />}
                <img src={resolveAssetPath(url)} alt="" loading="lazy" className="block h-[72px] w-full object-cover" />
                <span className="block truncate bg-tide-abyss px-2 py-1 text-[11px] text-tide-ice">{name}</span>
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Size" note="Makes text, icons and windows larger.">
        <div className="flex gap-2">
          {DISPLAY_SCALES.map((scale) => (
            <button
              key={scale}
              type="button"
              aria-pressed={settings.displayScale === scale}
              onClick={() => setDisplayScale(scale)}
              className={`cursor-pointer rounded-lg border px-4 py-1.5 font-mono text-xs font-bold ${FOCUS_RING} ${
                settings.displayScale === scale ? 'border-accent bg-accent text-ink' : 'border-tide-line bg-tide-bar text-white hover:bg-tide-line'
              }`}
            >
              {Math.round(scale * 100)}%
            </button>
          ))}
        </div>
      </Section>

      <Section title="Fullscreen" note="Leaves only the desktop on your screen. Press Esc to go back.">
        <button type="button" onClick={() => void toggleFullscreen()} className={PLAIN_BUTTON}>
          {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" /> : <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />}
          {isFullscreen ? 'Leave fullscreen' : 'Enter fullscreen'}
        </button>
      </Section>
    </>
  );
};
