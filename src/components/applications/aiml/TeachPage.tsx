import React from 'react';
import { emptyDrawing, isEmpty } from '@/features/aiml/drawing';
import { LESSON_STEPS } from '@/features/aiml/lesson';
import { CLASSES, PARAMETERS } from '@/features/aiml/network';
import { DVALINS_RUNES, getName, NAME_LENGTH } from '@/features/aiml/runes';
import type { Mind } from '@/features/aiml/useMind';
import { PLAIN_BUTTON, PRIMARY_BUTTON, TEXT_FIELD } from '@/components/shared/styles';
import { DrawPad } from './DrawPad';
import { NeuronWall } from './NeuronWall';
import { toPercent } from './parts';

const WIDTH = 300;
const HEIGHT = 64;
const TOP_ERROR = 1.4;
/** The error of a mind that finds every answer equally likely. */
const GUESSING = Math.log(CLASSES);
const toY = (error: number): number => HEIGHT * (1 - Math.min(error, TOP_ERROR) / TOP_ERROR);

const ErrorCurve: React.FC<{ errors: readonly number[]; steps: number }> = ({ errors, steps }) => {
  const width = (steps / LESSON_STEPS) * WIDTH;
  const points = errors.map((error, i) => `${((i + 1) / errors.length) * width},${toY(error)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label="Its error during the lesson" className="w-full rounded-lg bg-tide-abyss">
      <line x1="0" x2={WIDTH} y1={toY(GUESSING)} y2={toY(GUESSING)} strokeDasharray="3 4" className="stroke-tide-line" />
      <text x={WIDTH - 4} y={toY(GUESSING) - 4} textAnchor="end" fontSize="8" className="fill-tide-mist">pure guessing</text>
      <polyline points={points} fill="none" strokeWidth="1.5" className="stroke-tide-glow" />
    </svg>
  );
};

function getStory({ isLearning, steps, score }: Mind, isMissing: boolean): string {
  if (isMissing) return 'One sheet is empty. Draw something on it first.';
  if (isLearning) return `Lesson ${steps} of ${LESSON_STEPS}. Watch the static turn into shapes.`;
  if (score === null) return `An empty mind: ${PARAMETERS.toLocaleString('en')} random numbers. It has never seen a rune.`;
  return `It named ${toPercent(score)} of 300 new variations correctly. Nobody told it what to look for.`;
}

export const TeachPage: React.FC<{ mind: Mind }> = ({ mind }) => {
  const { runes, network, errors, steps, score, isLearning, changeRune, teach, forget } = mind;
  const isMissing = runes.some(({ drawing }) => isEmpty(drawing));
  return (
    <div className="flex flex-wrap gap-5">
      <section aria-label="Your runes" className="min-w-0 flex-[1_1_300px]">
        <p className="mb-3 text-xs leading-relaxed">Keep Dvalin's runes, or draw three of your own and name them: initials, faces, anything.</p>
        <div className="grid grid-cols-3 gap-3">
          {runes.map((rune, i) => (
            <div key={i} className="min-w-0 space-y-1.5">
              <DrawPad
                drawing={rune.drawing}
                label={`${getName(rune, i)}, a sheet to draw on`}
                isDisabled={isLearning}
                onDraw={(draw) => changeRune(i, (before) => ({ ...before, drawing: draw(before.drawing) }))}
                className="w-full"
              />
              <input
                type="text"
                value={rune.name}
                maxLength={NAME_LENGTH}
                aria-label={`Name of rune ${i + 1}`}
                placeholder={`Rune ${i + 1}`}
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => changeRune(i, (before) => ({ ...before, name: event.target.value }))}
                className={`${TEXT_FIELD} w-full text-center`}
              />
              <button
                type="button"
                disabled={isLearning}
                aria-label={isEmpty(rune.drawing) ? `Bring back Dvalin's rune ${i + 1}` : `Clear ${getName(rune, i)}`}
                onClick={() => changeRune(i, (before) => (isEmpty(before.drawing) ? DVALINS_RUNES[i] : { ...before, drawing: emptyDrawing() }))}
                className={`${PLAIN_BUTTON} w-full`}
              >
                {isEmpty(rune.drawing) ? 'Bring back' : 'Clear'}
              </button>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" data-window-focus disabled={isLearning || isMissing} onClick={teach} className={PRIMARY_BUTTON}>
            {isLearning ? 'Learning…' : score === null ? 'Teach it' : 'Teach it again'}
          </button>
          <button type="button" disabled={isLearning || score === null} onClick={forget} className={PLAIN_BUTTON}>Empty its mind</button>
        </div>
      </section>
      <section aria-label="Its mind" className="min-w-0 flex-[1_1_300px] space-y-3">
        <p role="status" className="min-h-9 text-xs font-bold leading-relaxed text-white">{getStory(mind, isMissing)}</p>
        <NeuronWall network={network} />
        <ErrorCurve errors={errors} steps={steps} />
      </section>
    </div>
  );
};
