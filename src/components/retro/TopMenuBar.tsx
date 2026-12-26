import React, { useEffect, useState } from 'react';
import { Wifi } from 'lucide-react';
import { useWindowManager } from '@/features/desktop/WindowContext';
import { playSound } from '@/features/sound/systemSounds';
import { toggleFullscreen } from '@/utils/fullscreen';
import { BerryLogo } from './BerryLogo';

interface MenuItem {
  label: string;
  /** Without an action the item is shown as unavailable. */
  onChoose?: () => void;
}

const CLOCK_MS = 1_000;

function getTime(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export const TopMenuBar: React.FC = () => {
  const { openWindow } = useWindowManager();
  const [time, setTime] = useState<string>(getTime);
  const [activeMenu, setActiveMenu] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setTime(getTime()), CLOCK_MS);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const closeOutside = (event: MouseEvent): void => {
      if (!(event.target as HTMLElement).closest('.top-menu-bar')) setActiveMenu(null);
    };
    const closeWithEscape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setActiveMenu(null);
    };
    window.addEventListener('click', closeOutside);
    window.addEventListener('keydown', closeWithEscape);
    return () => {
      window.removeEventListener('click', closeOutside);
      window.removeEventListener('keydown', closeWithEscape);
    };
  }, []);

  const menus: { name: string; label?: string; items: MenuItem[] }[] = [
    {
      name: 'Dvalin Menu',
      items: [
        { label: 'About This OS', onChoose: () => openWindow('about') },
        { label: 'System Info', onChoose: () => openWindow('system-info') },
        { label: 'Settings', onChoose: () => openWindow('control-panel') },
        { label: 'Licenses', onChoose: () => openWindow('licenses') },
        { label: 'Erase Memory…', onChoose: () => openWindow('erase-memory') },
        { label: 'Shut Down', onChoose: () => openWindow('shut-down') },
      ],
    },
    {
      name: 'File',
      label: 'File',
      items: [
        { label: 'Open Text Editor', onChoose: () => openWindow('text-editor') },
        { label: 'Open Terminal', onChoose: () => openWindow('terminal') },
        { label: 'Open File Explorer', onChoose: () => openWindow('file-explorer') },
      ],
    },
    { name: 'Edit', label: 'Edit', items: [{ label: 'Cut' }, { label: 'Copy' }, { label: 'Paste' }] },
    {
      name: 'View',
      label: 'View',
      items: [
        { label: 'Fullscreen on or off', onChoose: () => void toggleFullscreen() },
        { label: 'Wallpapers', onChoose: () => openWindow('control-panel') },
      ],
    },
  ];

  return (
    <header className="top-menu-bar relative z-40 flex h-10 shrink-0 select-none items-center justify-between border-b border-tide-glow/25 bg-tide-bar/95 px-4 font-mono text-[13px] font-bold text-white shadow-sm">
      <div className="flex items-center gap-3">
        {menus.map(({ name, label, items }) => (
          <div key={name} className="relative">
            <button
              type="button"
              aria-label={label ? undefined : name}
              aria-haspopup="menu"
              aria-expanded={activeMenu === name}
              onClick={() => {
                playSound('tick');
                setActiveMenu(activeMenu === name ? null : name);
              }}
              onMouseEnter={() => activeMenu && setActiveMenu(name)}
              className={`flex h-8 cursor-pointer items-center rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-tide-glow ${label ? 'px-2.5' : 'px-1'} ${activeMenu === name ? 'bg-tide-abyss' : 'hover:bg-white/15'}`}
            >
              {label ?? <BerryLogo size={26} />}
            </button>
            {activeMenu === name && (
              <div role="menu" className="absolute left-0 top-full w-max min-w-44 border-2 border-tide-glow bg-tide-deep/85 p-1.5 shadow-[4px_4px_0_rgb(0_0_0/0.45)]">
                {items.map(({ label: itemLabel, onChoose }) => (
                  <button
                    key={itemLabel}
                    type="button"
                    role="menuitem"
                    disabled={!onChoose}
                    onClick={() => {
                      onChoose?.();
                      setActiveMenu(null);
                    }}
                    className="block w-full cursor-pointer whitespace-nowrap px-3 py-1.5 text-left text-tide-ice hover:bg-accent hover:text-ink focus-visible:bg-accent focus-visible:text-ink focus-visible:outline-none disabled:cursor-default disabled:bg-transparent disabled:text-tide-mist/60"
                  >
                    {itemLabel}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex items-center gap-4">
        <Wifi className="h-[18px] w-[18px]" strokeWidth={2.2} aria-label="Connected" />
        <div title="Battery full" className="relative flex h-3.5 w-6 items-center rounded-[3px] border border-white p-[1.5px]">
          <div className="h-full w-full rounded-[1px] bg-accent" />
          <div className="absolute -right-[3.5px] top-1/2 h-[6px] w-[2px] -translate-y-1/2 rounded-r-[1px] bg-white" />
        </div>
        <time className="tabular-nums tracking-wider">{time}</time>
      </div>
    </header>
  );
};
