import React, { useState } from 'react';
import { Archive, LucideIcon, Palette, Power, Volume2 } from 'lucide-react';
import { FOCUS_RING } from '@/components/shared/styles';
import { AppearanceSection } from './control-panel/AppearanceSection';
import { PowerSection } from './control-panel/PowerSection';
import { SessionsSection } from './control-panel/SessionsSection';
import { SoundSection } from './control-panel/SoundSection';

const PAGES: readonly { name: string; Icon: LucideIcon; Content: React.FC }[] = [
  { name: 'Appearance', Icon: Palette, Content: AppearanceSection },
  { name: 'Sound', Icon: Volume2, Content: SoundSection },
  { name: 'Saved sessions', Icon: Archive, Content: SessionsSection },
  { name: 'Power', Icon: Power, Content: PowerSection },
];

export const ControlPanelApp: React.FC = () => {
  const [pageIndex, setPageIndex] = useState<number>(0);
  const { Content, name: pageName } = PAGES[pageIndex];

  return (
    <div className="flex h-full w-full select-none overflow-hidden bg-tide-deep text-tide-ice">
      <nav aria-label="Control Panel" className="flex w-44 shrink-0 flex-col gap-1 border-r border-tide-line bg-tide-abyss p-2">
        {PAGES.map(({ name, Icon }, index) => {
          const isCurrent = index === pageIndex;
          return (
            <button
              key={name}
              type="button"
              aria-current={isCurrent ? 'page' : undefined}
              onClick={() => setPageIndex(index)}
              className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left font-mono text-xs ${FOCUS_RING} ${
                isCurrent ? 'bg-tide-bar font-bold text-white' : 'text-tide-ice hover:bg-white/5'
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${isCurrent ? 'text-accent' : 'text-tide-glow'}`} aria-hidden="true" />
              {name}
            </button>
          );
        })}
      </nav>
      <div key={pageName} className="min-w-0 flex-1 overflow-y-auto px-6 py-5">
        <div className="mx-auto max-w-4xl"><Content /></div>
      </div>
    </div>
  );
};
