import React, { useMemo, useState } from 'react';
import { emptyDrawing, isEmpty } from '@/features/aiml/drawing';
import { Drawing, getAnswer, think } from '@/features/aiml/network';
import type { Mind } from '@/features/aiml/useMind';
import { PLAIN_BUTTON } from '@/components/shared/styles';
import { DrawPad } from './DrawPad';
import { NeuronWall } from './NeuronWall';
import { Choice, Odds, toPercent, Untaught } from './parts';

export const TestPage: React.FC<{ mind: Mind; names: readonly string[] }> = ({ mind: { runes, network, score }, names }) => {
  const [drawing, setDrawing] = useState<Drawing>(emptyDrawing);
  const { neurons, odds } = useMemo(() => think(network, drawing), [network, drawing]);
  const answer = getAnswer(odds);
  const reading = `${names[answer]}, ${toPercent(odds[answer])} sure`;
  return (
    <div className="flex flex-wrap gap-5">
      <section aria-label="Your drawing" className="min-w-0 flex-[1_1_260px] space-y-3">
        <DrawPad drawing={drawing} label="A sheet to draw on" onDraw={setDrawing} className="w-full max-w-[300px]" />
        <Choice label="Or show it" names={names} chosen={null} onChoose={(i) => setDrawing(runes[i].drawing)} />
        <button type="button" disabled={!drawing.some((ink) => ink > 0)} onClick={() => setDrawing(emptyDrawing())} className={PLAIN_BUTTON}>Clear</button>
      </section>
      <section aria-label="Its answer" className="min-w-0 flex-[1_1_320px] space-y-4">
        {score === null && <Untaught />}
        <p role="status" className="text-sm font-bold text-white">
          {isEmpty(drawing) ? `An empty sheet, and still it says: ${reading}.` : `It reads ${reading}.`}
        </p>
        <Odds names={names} odds={odds} />
        <p className="text-xs leading-relaxed">
          Draw one of your runes. Then draw a fish. It knows three names and nothing else, so it can never answer "I don't know".
        </p>
        <NeuronWall network={network} firing={neurons} />
      </section>
    </div>
  );
};
