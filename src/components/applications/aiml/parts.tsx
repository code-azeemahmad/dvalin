import React from 'react';
import { PLAIN_BUTTON, PRIMARY_BUTTON } from '@/components/shared/styles';
import { getAnswer } from '@/features/aiml/network';

/** From 0 to 1 as a percentage. Nearly sure is not the same as sure. */
export const toPercent = (part: number): string => (part > 0.999 && part < 1 ? '99.9%' : `${Math.round(part * 100)}%`);

/** How sure the mind is of each name. */
export const Odds: React.FC<{ names: readonly string[]; odds: Float32Array }> = ({ names, odds }) => {
  const answer = getAnswer(odds);
  return (
    <ul className="space-y-1.5" aria-label="How sure it is">
      {names.map((name, i) => (
        <li key={i} className={`flex items-center gap-2 text-xs ${i === answer ? 'font-bold text-white' : 'text-tide-mist'}`}>
          <span className="w-20 truncate">{name}</span>
          <span className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-tide-abyss" aria-hidden="true">
            <span className={`block h-full ${i === answer ? 'bg-accent' : 'bg-tide-line'}`} style={{ width: `${odds[i] * 100}%` }} />
          </span>
          <span className="w-11 text-right tabular-nums">{toPercent(odds[i])}</span>
        </li>
      ))}
    </ul>
  );
};

interface ChoiceProps {
  label: string;
  names: readonly string[];
  chosen: number | null;
  isDisabled?: (index: number) => boolean;
  onChoose: (index: number) => void;
}

/** One button per rune. */
export const Choice: React.FC<ChoiceProps> = ({ label, names, chosen, isDisabled, onChoose }) => (
  <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2">
    <span className="text-xs text-tide-mist">{label}</span>
    {names.map((name, i) => (
      <button key={i} type="button" aria-pressed={i === chosen} disabled={isDisabled?.(i)} onClick={() => onChoose(i)} className={i === chosen ? PRIMARY_BUTTON : PLAIN_BUTTON}>
        {name}
      </button>
    ))}
  </div>
);

export const Untaught: React.FC = () => (
  <p className="rounded-lg border border-tide-line bg-tide-bar px-3 py-2 text-xs leading-relaxed text-white">
    This mind has not been taught yet, so all you get is noise. Teach it first, then come back.
  </p>
);
