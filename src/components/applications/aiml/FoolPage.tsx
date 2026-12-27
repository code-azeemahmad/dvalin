import React, { useMemo, useState } from 'react';
import { findTrick, MAX_CHANGE } from '@/features/aiml/backwards';
import { CLASSES, Drawing, getAnswer, Network, think } from '@/features/aiml/network';
import type { Mind } from '@/features/aiml/useMind';
import { InkGrid } from './InkGrid';
import { Choice, Odds, toPercent, Untaught } from './parts';

interface SheetProps {
  title: string;
  values: Float32Array;
  isSigned?: boolean;
  children: React.ReactNode;
}

const Sheet: React.FC<SheetProps> = ({ title, values, isSigned, children }) => (
  <figure className="min-w-0 flex-[1_1_170px]">
    <InkGrid values={values} isSigned={isSigned} role="img" aria-label={title} className="w-full max-w-[180px] rounded-lg border border-tide-line" />
    <figcaption className="mt-2 space-y-2 text-xs">
      <span className="block font-bold text-white">{title}</span>
      {children}
    </figcaption>
  </figure>
);

interface TrickProps {
  network: Network;
  original: Drawing;
  names: readonly string[];
  from: number;
  to: number;
}

const TrickView: React.FC<TrickProps> = ({ network, original, names, from, to }) => {
  const trick = useMemo(() => findTrick(network, original, to), [network, original, to]);
  const before = useMemo(() => think(network, original).odds, [network, original]);
  if (getAnswer(before) !== from) {
    return <p role="status" className="text-xs text-white">It does not read this {names[from]} correctly, so there is nothing to spoil. Teach it again first.</p>;
  }
  if (!trick) {
    return <p role="status" className="text-xs text-white">It holds out: no change of up to {toPercent(MAX_CHANGE)} per square made it sure of {names[to]}.</p>;
  }
  const after = think(network, trick.drawing).odds;
  return (
    <>
      <div className="flex flex-wrap gap-4">
        <Sheet title={`Your ${names[from]}`} values={original}><Odds names={names} odds={before} /></Sheet>
        <Sheet title="The poison, made visible" values={trick.drawing.map((ink, i) => ink - original[i])} isSigned>
          <span className="block leading-relaxed text-tide-mist">
            <span className="text-tide-glow">Blue</span> adds ink, <span className="text-[#f5792a]">orange</span> takes it away. Never more than {toPercent(trick.change)} in one square.
          </span>
        </Sheet>
        <Sheet title="Both together" values={trick.drawing}><Odds names={names} odds={after} /></Sheet>
      </div>
      <p role="status" className="text-xs leading-relaxed text-white">
        You still see {names[from]}. It sees {names[to]}, and is {toPercent(after[to])} sure. Being sure and being right are two different things.
      </p>
    </>
  );
};

export const FoolPage: React.FC<{ mind: Mind; names: readonly string[] }> = ({ mind: { runes, network, score }, names }) => {
  const [from, setFrom] = useState<number>(0);
  const [to, setTo] = useState<number>(1);
  const show = (index: number): void => {
    setFrom(index);
    if (index === to) setTo((index + 1) % CLASSES);
  };
  if (score === null) return <Untaught />;
  return (
    <div className="space-y-4">
      <p className="text-xs leading-relaxed">The same trick, aimed at a finished drawing: a thin haze, computed square by square, that changes its mind but not yours.</p>
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        <Choice label="Take" names={names} chosen={from} onChoose={show} />
        <Choice label="Make it see" names={names} chosen={to} isDisabled={(i) => i === from} onChoose={setTo} />
      </div>
      <TrickView network={network} original={runes[from].drawing} names={names} from={from} to={to} />
    </div>
  );
};
