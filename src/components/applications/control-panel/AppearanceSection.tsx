import React, { useEffect, useState } from 'react';
import { Check, Maximize2, Minimize2 } from 'lucide-react';
import { DISPLAY_SCALES, useSettings } from '@/features/settings/useSettings';
import { getThemeVariables, Theme, THEMES } from '@/features/desktop/themes';
import { isSameWallpaper, WALLPAPERS } from '@/features/desktop/wallpapers';
import { FOCUS_RING, PLAIN_BUTTON } from '@/components/shared/styles';
import { resolveAssetPath } from '@/utils/assetPath';
import { toggleFullscreen } from '@/utils/fullscreen';
import { Section } from './Section';

/** A small desktop drawn in the theme's own colours. */
const ThemePreview: React.FC<{ theme: Theme }> = ({ theme }) => (
  <span
    aria-hidden="true"
    className="relative block h-28 overflow-hidden bg-cover bg-center"
    style={{ backgroundImage: `url("${resolveAssetPath(theme.wallpaper)}")` }}
  >
    <span className="absolute inset-x-0 top-0 h-2 bg-tide-bar/90" />
    <span className="absolute left-[18%] top-5 block h-14 w-[64%] overflow-hidden rounded border border-tide-line bg-tide-deep shadow-lg">
      <span className="flex h-2.5 items-center gap-1 bg-tide-bar px-1.5">
        <span className="h-1 w-1 rounded-full bg-accent" />
        <span className="h-0.5 w-8 rounded bg-white/80" />
      </span>
      <span className="flex gap-1.5 p-1.5">
        <span className="flex-1 space-y-1">
          <span className="block h-1 w-4/5 rounded bg-tide-ice" />
          <span className="block h-1 w-3/5 rounded bg-tide-mist" />
          <span className="block h-1 w-2/3 rounded bg-tide-mist" />
        </span>
        <span className="mt-4 h-3 w-7 rounded-sm bg-accent" />
      </span>
    </span>
    <span className="absolute bottom-1.5 left-1/2 flex -translate-x-1/2 gap-1 rounded bg-tide-deep/80 p-1">
      {[0, 1, 2, 3].map((tile) => <span key={tile} className="h-2.5 w-2.5 rounded-[3px] bg-porcelain" />)}
    </span>
  </span>
);

const Chosen: React.FC = () => (
  <span className="absolute right-1.5 top-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full border border-black bg-accent text-ink">
    <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
  </span>
);

const getCardClass = (isChosen: boolean): string =>
  `relative block w-full cursor-pointer overflow-hidden rounded-xl border-2 text-left ${FOCUS_RING} ${isChosen ? 'border-accent' : 'border-black hover:border-tide-glow'}`;

export const AppearanceSection: React.FC = () => {
  const { settings, setTheme, setWallpaper, setDisplayScale } = useSettings();
  const [isFullscreen, setIsFullscreen] = useState<boolean>(Boolean(document.fullscreenElement));

  useEffect(() => {
    const update = (): void => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);

  return (
    <>
      <Section title="Theme" note="Changes the colours of everything, and the wallpaper.">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-3">
          {THEMES.map((theme) => (
            <button
              key={theme.id}
              type="button"
              aria-pressed={settings.theme === theme.id}
              onClick={() => setTheme(theme.id)}
              style={getThemeVariables(theme)}
              className={getCardClass(settings.theme === theme.id)}
            >
              {settings.theme === theme.id && <Chosen />}
              <ThemePreview theme={theme} />
              <span className="block border-t border-black bg-tide-deep px-3 py-2">
                <span className="block font-mono text-xs font-bold text-white">{theme.name}</span>
                <span className="mt-0.5 block text-[11px] leading-snug text-tide-mist">{theme.description}</span>
              </span>
            </button>
          ))}
        </div>
      </Section>

      <Section title="Wallpaper" note="Every picture goes with every theme.">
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
