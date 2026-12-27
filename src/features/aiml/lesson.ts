import { vary } from './drawing';
import { CLASSES, Drawing, Example, getAnswer, learn, Network, Random, think } from './network';

export const LESSON_STEPS = 600;
const BATCH = 16;
const RATE = 0.1;
/** Forgets what it does not use, which keeps the neurons' pictures clean. */
const DECAY = 0.01;
const EXAM_QUESTIONS = 300;

const makeExample = (drawings: readonly Drawing[], answer: number, random: Random): Example => ({ drawing: vary(drawings[answer], random), answer });

/** One look at a handful of new variations. */
export function takeStep(network: Network, drawings: readonly Drawing[], random: Random): { network: Network; error: number } {
  const batch = Array.from({ length: BATCH }, () => makeExample(drawings, Math.floor(random() * CLASSES), random));
  return learn(network, batch, RATE, DECAY);
}

/** The part it gets right, from 0 to 1, of variations it has never seen. */
export function takeExam(network: Network, drawings: readonly Drawing[], random: Random): number {
  const right = Array.from({ length: EXAM_QUESTIONS }, (_, i) => makeExample(drawings, i % CLASSES, random))
    .filter(({ drawing, answer }) => getAnswer(think(network, drawing).odds) === answer);
  return right.length / EXAM_QUESTIONS;
}
