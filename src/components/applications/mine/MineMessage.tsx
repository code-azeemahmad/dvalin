import React from 'react';
import type { LostTo } from '@/features/mine/types';
import type { Mine } from '@/features/mine/useMine';
import { PRIMARY_BUTTON } from '@/components/shared/styles';

const LOSSES: Readonly<Record<LostTo, readonly [string, string]>> = {
  dark: ['The light went out', 'Turn back while the lantern still burns, or look for oil.'],
  boulder: ['A boulder fell on you', 'When one starts to shake, step aside.'],
  lava: ['You stepped into lava', 'It glows in the dark. Dig around it.'],
};

const CONTROLS: readonly (readonly [string, string])[] = [
  ['Arrows or WASD', 'move and dig'],
  ['Press and hold', 'go that way, with finger or mouse'],
  ['Enter', 'end the run, at the surface'],
  ['P or Space', 'pause'],
];

interface Message {
  title: string;
  text: string;
  button: string;
}

function getMessage({ phase, run, isBest }: Mine): Message {
  if (phase === 'ready') {
    return {
      title: "Dvalin's Mine",
      text: 'Dig for gems and climb out before your lantern dies. The deeper you go, the better they get and the faster it burns.',
      button: 'Start digging',
    };
  }
  if (phase === 'paused') return { title: 'Paused', text: 'The lantern waits for you.', button: 'Keep digging' };
  if (run.status === 'lost') {
    const [title, tip] = LOSSES[run.lostTo ?? 'dark'];
    const loss = run.haul > 0 ? `Your haul of ${run.haul.toLocaleString('en')} stays in the mine. ` : '';
    return { title, text: `${loss}${tip}`, button: 'Dig again' };
  }
  const haul = `You brought home ${run.haul.toLocaleString('en')} from ${run.deepest} m deep.`;
  return { title: isBest ? 'Your best haul yet' : 'Home again', text: haul, button: 'Dig again' };
}

/** What lies over the mine while no run is going on. Results are also read aloud. */
export const MineMessage: React.FC<{ mine: Mine; onContinue: () => void }> = ({ mine, onContinue }) => {
  const isShown = mine.phase !== 'playing';
  const { title, text, button } = getMessage(mine);
  return (
    <div className={isShown ? 'absolute inset-0 flex items-center justify-center overflow-auto bg-black/55 p-4' : 'sr-only'}>
      <div className={isShown ? 'm-auto w-full max-w-sm rounded-xl border border-tide-line bg-tide-deep p-5 text-center shadow-2xl' : ''}>
        <div role="status">
          {isShown && (
            <>
              <h2 className="font-mono text-lg font-bold text-white">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-tide-ice">{text}</p>
            </>
          )}
        </div>
        {isShown && (
          <>
            {mine.phase === 'ready' && (
              <dl className="mx-auto mt-4 grid w-fit grid-cols-[auto_auto] gap-x-4 gap-y-1 text-left text-xs">
                {CONTROLS.map(([keys, action]) => (
                  <React.Fragment key={keys}>
                    <dt className="font-mono font-bold text-white">{keys}</dt>
                    <dd className="text-tide-mist">{action}</dd>
                  </React.Fragment>
                ))}
              </dl>
            )}
            <button type="button" onClick={onContinue} className={`${PRIMARY_BUTTON} mt-4`}>{button}</button>
          </>
        )}
      </div>
    </div>
  );
};
