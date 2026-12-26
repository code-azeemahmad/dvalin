import React from 'react';
import { ExternalLink } from 'lucide-react';
import { BerryLogo } from '@/components/retro/BerryLogo';
import { SOCIAL_LINKS } from '@/components/retro/MySocialsModal';
import { resolveAssetPath } from '@/utils/assetPath';
import { FOCUS_RING } from '@/components/shared/styles';
import { OS_VERSION } from '@/features/desktop/version';

export const AboutApp: React.FC = () => (
  <div className="flex h-full w-full select-none flex-col items-center overflow-y-auto bg-tide-deep px-6 py-7 text-center text-tide-ice">
    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border-2 border-black bg-porcelain shadow-[0_4px_0_#000]">
      <BerryLogo size={52} />
    </div>
    <h1 className="mt-5 font-mono text-2xl font-bold text-white">Dvalin OS</h1>
    <p className="mt-1 text-xs text-tide-mist">
      Version {OS_VERSION}
      <span aria-hidden="true"> · </span>
      <a href={resolveAssetPath('about')} target="_blank" rel="noopener" className={`rounded text-tide-ice underline hover:text-white ${FOCUS_RING}`}>
        More about Dvalin OS
      </a>
    </p>
    <p className="mt-4 text-sm">Created and designed by Azeem Ahmad</p>

    <ul aria-label="Find Azeem Ahmad" className="mt-5 grid w-full max-w-sm grid-cols-2 gap-2">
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
  </div>
);
