import React from 'react';
import { ExternalLink } from 'lucide-react';
import { BerryLogo } from '@/components/retro/BerryLogo';
import { SOCIAL_LINKS } from '@/components/retro/MySocialsModal';
import { PixelIcon, PixelIconName } from '@/components/shared/PixelIcon';
import { FOCUS_RING } from '@/components/shared/styles';
import { OS_VERSION } from '@/features/desktop/version';
import { resolveAssetPath } from '@/utils/assetPath';

const HIGHLIGHTS: readonly { icon: PixelIconName; title: string; text: string }[] = [
  { icon: 'screen', title: 'A real system inside', text: 'The Terminal is no imitation. A small, complete computer system runs behind it and answers every command you type.' },
  { icon: 'pickaxe', title: 'Room to work and play', text: "Write, calculate and visit websites as they looked long ago. Then put on a disc, or dig for gems in Dvalin's Mine." },
  { icon: 'house', title: 'It lives with you', text: 'The system runs on your own device. Your documents, wallpaper and saved sessions stay in this browser.' },
];

const HEADING = 'font-mono text-sm font-bold text-white';

export const AboutApp: React.FC = () => (
  <div className="h-full w-full select-none overflow-y-auto bg-tide-deep text-tide-ice">
    <header className="flex items-center gap-5 border-b border-tide-line bg-tide-abyss px-6 py-5">
      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border-2 border-black bg-porcelain shadow-[0_4px_0_#000]">
        <BerryLogo size={52} />
      </div>
      <div className="min-w-0">
        <h1 className="font-mono text-2xl font-bold text-white">Dvalin OS</h1>
        <p className="mt-1 text-sm">A retro desktop with a dragon on the wall</p>
        <p className="mt-1 font-mono text-xs text-tide-mist">Version {OS_VERSION}</p>
      </div>
    </header>

    <div className="space-y-6 px-6 py-5 text-sm leading-relaxed">
      <p>
        Dvalin OS is a whole desktop in a single browser tab. There is nothing to install and no account to make: press Enter, and the
        windows, the dock and everything in them are yours to explore.
      </p>

      <ul aria-label="What makes it special" className="space-y-4">
        {HIGHLIGHTS.map(({ icon, title, text }) => (
          <li key={title} className="flex gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-black/40 bg-porcelain">
              <PixelIcon name={icon} className="h-8 w-8" />
            </span>
            <div className="min-w-0">
              <h2 className={HEADING}>{title}</h2>
              <p className="mt-0.5 text-[13px]">{text}</p>
            </div>
          </li>
        ))}
      </ul>

      <section className="border-t border-tide-line pt-5">
        <h2 className={HEADING}>Who made it</h2>
        <p className="mt-1">
          Dvalin OS is created and designed by Azeem Ahmad, who loves old desktops, pixel art and dragons, and wanted one place where all
          three could live together.
        </p>
        <ul aria-label="Find Azeem Ahmad" className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2">
          {SOCIAL_LINKS.map(({ id, name, url, iconSrc }) => (
            <li key={id}>
              <a href={url} target="_blank" rel="noopener noreferrer" className={`flex items-center gap-2.5 rounded-lg border border-tide-line bg-tide-bar px-3 py-2 text-xs font-bold text-white hover:bg-tide-line ${FOCUS_RING}`}>
                <img src={iconSrc} alt="" className="h-5 w-5 rounded" />
                {name}
                <ExternalLink className="ml-auto h-3 w-3 text-tide-ice" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
        <a href={resolveAssetPath('about')} target="_blank" rel="noopener" className={`mt-4 inline-block rounded text-xs underline hover:text-white ${FOCUS_RING}`}>
          More about Dvalin OS
        </a>
      </section>
    </div>
  </div>
);
