import { beforeAll, describe, expect, it } from 'vitest';
import { DREAM_STEPS, dreamOn, fallAsleep, findTrick, MAX_CHANGE } from '@/features/aiml/backwards';
import { drawLine, drawStrokes, emptyDrawing, isEmpty, vary } from '@/features/aiml/drawing';
import { LESSON_STEPS, takeExam, takeStep } from '@/features/aiml/lesson';
import { CLASSES, createNetwork, getAnswer, getError, getInkSlope, INPUTS, learn, Network, NEURONS, PARAMETERS, think } from '@/features/aiml/network';
import { DVALINS_RUNES, getName } from '@/features/aiml/runes';
import { seeded } from './random';

const DRAWINGS = DVALINS_RUNES.map(({ drawing }) => drawing);
const ANSWERS = [0, 1, 2];

function teach(seed: number): { network: Network; errors: number[] } {
  const random = seeded(seed);
  const errors: number[] = [];
  let network = createNetwork(random);
  for (let i = 0; i < LESSON_STEPS; i += 1) {
    const step = takeStep(network, DRAWINGS, random);
    network = step.network;
    errors.push(step.error);
  }
  return { network, errors };
}

let taught: Network;
let errors: number[];
beforeAll(() => {
  ({ network: taught, errors } = teach(1));
}, 30_000);

describe('the network', () => {
  it('counts all its numbers', () => {
    const { look, lookBias, vote, voteBias } = createNetwork(seeded(1));
    expect(look.length + lookBias.length + vote.length + voteBias.length).toBe(PARAMETERS);
  });

  it('gives odds that add up to one', () => {
    const { odds, neurons } = think(createNetwork(seeded(2)), DRAWINGS[0]);
    expect(neurons).toHaveLength(NEURONS);
    expect(odds.reduce((sum, odd) => sum + odd, 0)).toBeCloseTo(1, 5);
  });

  it('knows how the error changes with the ink, as measured by changing the ink', () => {
    const network = createNetwork(seeded(3));
    const drawing = vary(DRAWINGS[1], seeded(4));
    const slope = getInkSlope(network, drawing, 2);
    const nudge = 0.01;
    for (const square of [0, 37, 120, 200, INPUTS - 1]) {
      const errorAt = (change: number): number =>
        getError(think(network, drawing.map((ink, i) => (i === square ? ink + change : ink))).odds, 2);
      expect(slope[square]).toBeCloseTo((errorAt(nudge) - errorAt(-nudge)) / (2 * nudge), 3);
    }
  });

  it('changes every kind of weight down its measured slope', () => {
    const network = createNetwork(seeded(5));
    const example = { drawing: DRAWINGS[0], answer: 1 };
    const rate = 0.1;
    const { network: after, error } = learn(network, [example], rate, 0);
    expect(error).toBeCloseTo(getError(think(network, example.drawing).odds, example.answer), 5);
    const nudge = 0.01;
    for (const [part, at] of [['look', 3 * INPUTS + 7 * 16 + 5], ['lookBias', 3], ['vote', NEURONS + 4], ['voteBias', 2]] as const) {
      const errorAt = (change: number): number =>
        getError(think({ ...network, [part]: network[part].map((weight, i) => (i === at ? weight + change : weight)) }, example.drawing).odds, example.answer);
      const measured = (errorAt(nudge) - errorAt(-nudge)) / (2 * nudge);
      expect(Math.abs(measured)).toBeGreaterThan(0);
      expect((network[part][at] - after[part][at]) / rate).toBeCloseTo(measured, 3);
    }
  });

  it('leaves the old network as it was', () => {
    const network = createNetwork(seeded(6));
    const before = network.look.slice();
    learn(network, [{ drawing: DRAWINGS[0], answer: 0 }], 0.1, 0.01);
    expect(network.look).toEqual(before);
  });
});

describe('a lesson', () => {
  it('takes it from guessing to naming new variations', () => {
    expect(errors[0]).toBeGreaterThan(0.7);
    expect(errors[errors.length - 1]).toBeLessThan(0.2);
    expect(takeExam(taught, DRAWINGS, seeded(9))).toBeGreaterThan(0.95);
  });

  it('starts near chance', () => {
    const scores = [1, 2, 3, 4, 5, 6].map((seed) => takeExam(createNetwork(seeded(seed)), DRAWINGS, seeded(seed)));
    const average = scores.reduce((sum, score) => sum + score, 0) / scores.length;
    expect(average).toBeGreaterThan(0.1);
    expect(average).toBeLessThan(0.6);
  });
});

describe('backwards', () => {
  it.each(ANSWERS)('dreams of rune %i from static', (answer) => {
    let drawing = fallAsleep(seeded(7));
    for (let i = 0; i < DREAM_STEPS; i += 1) drawing = dreamOn(taught, drawing, answer);
    expect(think(taught, drawing).odds[answer]).toBeGreaterThan(0.95);
    expect(drawing.every((ink) => ink >= 0 && ink <= 1)).toBe(true);
  });

  it.each(ANSWERS.flatMap((from) => ANSWERS.filter((to) => to !== from).map((to) => [from, to])))('makes it read rune %i as %i, within the change it reports', (from, to) => {
    expect(getAnswer(think(taught, DRAWINGS[from]).odds)).toBe(from);
    const trick = findTrick(taught, DRAWINGS[from], to);
    expect(trick).not.toBeNull();
    if (!trick) return;
    expect(think(taught, trick.drawing).odds[to]).toBeGreaterThanOrEqual(0.8);
    expect(trick.change).toBeLessThanOrEqual(MAX_CHANGE + 1e-6);
    trick.drawing.forEach((ink, i) => expect(Math.abs(ink - DRAWINGS[from][i])).toBeLessThanOrEqual(trick.change + 1e-6));
  });

  it('says so when no trick is found', () => {
    const deaf: Network = { ...taught, look: taught.look.map(() => 0), lookBias: taught.lookBias.map(() => 0), vote: taught.vote.map(() => 0), voteBias: new Float32Array(CLASSES) };
    expect(findTrick(deaf, DRAWINGS[0], 1)).toBeNull();
  });
});

describe('drawings', () => {
  it('puts ink along a line, also for a single dot, and keeps the sheet it was given', () => {
    const sheet = emptyDrawing();
    const line = drawLine(sheet, [2, 8], [14, 8]);
    expect(line[8 * 16 + 8]).toBeGreaterThan(0.5);
    expect(line[2 * 16 + 8]).toBe(0);
    expect(isEmpty(drawLine(sheet, [8, 8], [8, 8]))).toBe(false);
    expect(isEmpty(sheet)).toBe(true);
    expect(isEmpty(drawStrokes([]))).toBe(true);
  });

  it('varies a drawing without leaving the range of ink', () => {
    const varied = vary(DRAWINGS[0], seeded(8));
    expect(varied).not.toEqual(DRAWINGS[0]);
    expect(varied.every((ink) => ink >= 0 && ink <= 1)).toBe(true);
  });

  it('names a rune without a name by its place', () => {
    expect(getName({ name: '  ', drawing: DRAWINGS[0] }, 1)).toBe('Rune 2');
    expect(getName(DVALINS_RUNES[0], 0)).toBe('Gold');
  });
});
