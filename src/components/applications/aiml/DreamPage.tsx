import React, { useEffect, useMemo, useState } from 'react';
import { DREAM_STEPS, dreamOn, fallAsleep } from '@/features/aiml/backwards';
import { Drawing, think } from '@/features/aiml/network';
import type { Mind } from '@/features/aiml/useMind';
import { prefersReducedMotion } from '@/utils/reducedMotion';
import { InkGrid } from './InkGrid';
import { Choice, Odds, Untaught } from './parts';

interface Dream {
  answer: number;
  drawing: Drawing;
  steps: number;
}

const goOn = (network: Mind['network'], dream: Dream): Dream => ({ ...dream, drawing: dreamOn(network, dream.drawing, dream.answer), steps: dream.steps + 1 });

function finish(network: Mind['network'], start: Dream): Dream {
  let dream = start;
  while (dream.steps < DREAM_STEPS) dream = goOn(network, dream);
  return dream;
}

const Picture: React.FC<{ title: string; drawing: Drawing }> = ({ title, drawing }) => (
  <figure className="min-w-0 flex-1">
    <InkGrid values={drawing} role="img" aria-label={title} className="w-full rounded-lg border border-tide-line" />
    <figcaption className="mt-1.5 text-center text-xs text-tide-mist">{title}</figcaption>
  </figure>
);

export const DreamPage: React.FC<{ mind: Mind; names: readonly string[] }> = ({ mind: { runes, network, score }, names }) => {
  const [asleep] = useState<Drawing>(() => fallAsleep(Math.random));
  const [dream, setDream] = useState<Dream | null>(null);
  const isDreaming = dream !== null && dream.steps < DREAM_STEPS;

  useEffect(() => {
    if (!isDreaming) return;
    let frame = 0;
    const tick = (): void => {
      setDream((before) => before && goOn(network, before));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [isDreaming, network]);

  const startDream = (answer: number): void => {
    const start: Dream = { answer, drawing: fallAsleep(Math.random), steps: 0 };
    setDream(prefersReducedMotion() ? finish(network, start) : start);
  };

  const drawing = dream?.drawing ?? asleep;
  const odds = useMemo(() => think(network, drawing).odds, [network, drawing]);
  const others = names.filter((_, i) => i !== dream?.answer).join(' and ');
  return (
    <div className="space-y-4">
      {score === null && <Untaught />}
      <p className="text-xs leading-relaxed">
        Now run the mind backwards. Nobody draws here: it starts from static, and moves the ink toward whatever makes the mind surer.
      </p>
      <Choice label="Dream of" names={names} chosen={dream?.answer ?? null} onChoose={startDream} />
      <div className="flex flex-wrap gap-5">
        <div className="flex min-w-0 flex-[1_1_380px] gap-4">
          <Picture title={dream ? `Its dream of ${names[dream.answer]}` : 'Static'} drawing={drawing} />
          {dream && <Picture title={`The ${names[dream.answer]} you taught it`} drawing={runes[dream.answer].drawing} />}
        </div>
        <div className="min-w-0 flex-[1_1_260px] space-y-4">
          <Odds names={names} odds={odds} />
          <p role="status" className="text-xs leading-relaxed text-white">
            {isDreaming && 'Dreaming…'}
            {dream && !isDreaming && score !== null &&
              `This is the ${names[dream.answer]} in its head. Not quite yours? It never learnt what ${names[dream.answer]} is, only what tells it apart from ${others}.`}
          </p>
        </div>
      </div>
    </div>
  );
};
