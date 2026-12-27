import { Drawing, getAnswer, getInkSlope, GRID, INPUTS, Network, Random, think } from './network';

/**
 * Learning keeps the ink and changes the weights. Here the weights stay, and the ink changes:
 * toward an answer from nothing (a dream), or toward a wrong answer in tiny steps (a trick).
 */

export const DREAM_STEPS = 180;
const DREAM_RATE = 0.12;
const FADE = 0.97;
const SMOOTHING = 0.12;

const STATIC = 0.3;
const TRICK_STEPS = 10;
const TRICK_GROWTH = 0.01;
export const MAX_CHANGE = 0.5;
/** Fooled means sure of the wrong answer, not in doubt. */
const FOOLED = 0.8;

const clamp = (ink: number, low = 0, high = 1): number => Math.max(low, Math.min(high, ink));

/** Every square a little like its neighbours: without this a dream is only specks. */
const smooth = (drawing: Drawing): Drawing =>
  drawing.map((ink, i) => {
    const x = i % GRID;
    const near = [x > 0 ? i - 1 : -1, x < GRID - 1 ? i + 1 : -1, i - GRID, i + GRID].filter((n) => n >= 0 && n < INPUTS);
    return ink * (1 - SMOOTHING) + (SMOOTHING * near.reduce((sum, n) => sum + drawing[n], 0)) / near.length;
  });

/** What a dream starts from: static. */
export const fallAsleep = (random: Random): Drawing => Float32Array.from({ length: INPUTS }, () => random() * STATIC);

/** One step of ink toward whatever makes the network surer of the answer. */
export function dreamOn(network: Network, drawing: Drawing, answer: number): Drawing {
  const slope = getInkSlope(network, drawing, answer);
  const steepest = slope.reduce((most, value) => Math.max(most, Math.abs(value)), 0) || 1;
  return smooth(drawing.map((ink, i) => clamp(ink * FADE - (slope[i] / steepest) * DREAM_RATE)));
}

export interface Trick {
  drawing: Drawing;
  /** The most that any square was changed, from 0 to 1. */
  change: number;
}

function push(network: Network, original: Drawing, answer: number, change: number): Drawing {
  let drawing = original;
  for (let step = 0; step < TRICK_STEPS; step += 1) {
    const slope = getInkSlope(network, drawing, answer);
    drawing = drawing.map((ink, i) => clamp(ink - (Math.sign(slope[i]) * change) / 4, Math.max(0, original[i] - change), Math.min(1, original[i] + change)));
  }
  return drawing;
}

/** The smallest change found that makes the network sure of a wrong answer, or null. */
export function findTrick(network: Network, original: Drawing, answer: number): Trick | null {
  for (let change = TRICK_GROWTH; change <= MAX_CHANGE + 1e-9; change += TRICK_GROWTH) {
    const drawing = push(network, original, answer, change);
    const { odds } = think(network, drawing);
    if (getAnswer(odds) === answer && odds[answer] >= FOOLED) return { drawing, change };
  }
  return null;
}
