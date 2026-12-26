import React from 'react';
import { Pause } from 'lucide-react';
import { FULL_LIGHT } from '@/features/mine/balance';
import { canBank } from '@/features/mine/rules';
import type { Mine } from '@/features/mine/useMine';
import { PLAIN_BUTTON, PRIMARY_BUTTON } from '@/components/shared/styles';

const LOW_LIGHT = 25;

const Count: React.FC<{ id: string; label: string; children: React.ReactNode }> = ({ id, label, children }) => (
  <span className="whitespace-nowrap text-tide-mist">
    {label} <span data-testid={`mine-${id}`} className="font-bold tabular-nums text-white">{children}</span>
  </span>
);

interface MineBarProps {
  mine: Mine;
  onBank: () => void;
}

export const MineBar: React.FC<MineBarProps> = ({ mine: { phase, run, best, pause }, onBank }) => {
  const light = Math.ceil((run.light / FULL_LIGHT) * 100);
  return (
    <div className="flex min-h-12 shrink-0 flex-wrap items-center gap-x-4 gap-y-1 border-b border-tide-line bg-tide-bar px-3 py-1.5 font-mono text-xs">
      <Count id="haul" label="Haul">{run.haul.toLocaleString('en')}</Count>
      <Count id="depth" label="Depth">{run.y} m</Count>
      <Count id="best" label="Best">{best.toLocaleString('en')}</Count>
      <span className="flex items-center gap-2 text-tide-mist">
        Lantern
        <span role="meter" aria-label="Lantern" aria-valuemin={0} aria-valuemax={100} aria-valuenow={light} className="h-2 w-24 overflow-hidden rounded-full bg-tide-abyss">
          <span className={`block h-full ${light <= LOW_LIGHT ? 'bg-[#ff6b57]' : 'bg-accent'}`} style={{ width: `${light}%` }} />
        </span>
        <span data-testid="mine-light" className="w-9 tabular-nums text-white">{light}%</span>
      </span>
      {phase === 'playing' && (
        <span className="ml-auto flex gap-2">
          {canBank(run) && <button type="button" onClick={onBank} className={PRIMARY_BUTTON}>Bring it home</button>}
          <button type="button" aria-label="Pause" title="Pause (P)" onClick={pause} className={PLAIN_BUTTON}><Pause className="h-3.5 w-3.5" aria-hidden="true" /></button>
        </span>
      )}
    </div>
  );
};
