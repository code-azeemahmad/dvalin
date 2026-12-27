/** A drawing is a square of ink, row by row, from 0 (empty) to 1 (full). */
export type Drawing = Float32Array;
export type Random = () => number;

export const GRID = 16;
export const INPUTS = GRID * GRID;
export const NEURONS = 24;
export const CLASSES = 3;
/** Every number the network has to find by itself. */
export const PARAMETERS = (INPUTS + 1) * NEURONS + (NEURONS + 1) * CLASSES;

/** Two layers: ink to neurons, and neurons to answers. Never changed in place; learning gives a new one. */
export interface Network {
  /** One row of `INPUTS` weights per neuron. */
  look: Float32Array;
  lookBias: Float32Array;
  /** One row of `NEURONS` weights per answer. */
  vote: Float32Array;
  voteBias: Float32Array;
}

export interface Thought {
  /** How strongly each neuron fires, from -1 to 1. */
  neurons: Float32Array;
  /** How sure it is of each answer; together 1. */
  odds: Float32Array;
}

export interface Example {
  drawing: Drawing;
  answer: number;
}

const spread = (length: number, size: number, random: Random): Float32Array =>
  Float32Array.from({ length }, () => (random() * 2 - 1) * size);

/** A mind that knows nothing: small random numbers. */
export const createNetwork = (random: Random): Network => ({
  look: spread(INPUTS * NEURONS, 0.03, random),
  lookBias: new Float32Array(NEURONS),
  vote: spread(NEURONS * CLASSES, 0.3, random),
  voteBias: new Float32Array(CLASSES),
});

const softmax = (scores: Float32Array): Float32Array => {
  const highest = Math.max(...scores);
  const powers = scores.map((score) => Math.exp(score - highest));
  const total = powers.reduce((sum, power) => sum + power, 0);
  return powers.map((power) => power / total);
};

/** The forward pass. */
export function think({ look, lookBias, vote, voteBias }: Network, drawing: Drawing): Thought {
  const neurons = lookBias.map((bias, n) => {
    const row = n * INPUTS;
    let sum = bias;
    for (let i = 0; i < INPUTS; i += 1) sum += look[row + i] * drawing[i];
    return Math.tanh(sum);
  });
  const scores = voteBias.map((bias, c) => neurons.reduce((sum, fire, n) => sum + vote[c * NEURONS + n] * fire, bias));
  return { neurons, odds: softmax(scores) };
}

/** The answer it is surest of. */
export const getAnswer = (odds: Float32Array): number => odds.indexOf(Math.max(...odds));

/** How wrong it is: 0 when it is sure of the right answer. */
export const getError = (odds: Float32Array, answer: number): number => -Math.log(Math.max(odds[answer], 1e-7));

/** The blame of every answer and every neuron for the error: the heart of backpropagation. */
function getBlame({ vote }: Network, { neurons, odds }: Thought, answer: number): { answers: Float32Array; neurons: Float32Array } {
  const answers = odds.map((odd, c) => odd - (c === answer ? 1 : 0));
  return {
    answers,
    neurons: neurons.map((fire, n) => answers.reduce((sum, blame, c) => sum + blame * vote[c * NEURONS + n], 0) * (1 - fire * fire)),
  };
}

/** One step downhill on a handful of examples. The error is from before the step. */
export function learn(network: Network, batch: readonly Example[], rate: number, decay: number): { network: Network; error: number } {
  const look = network.look.map((weight) => weight * (1 - rate * decay));
  const vote = network.vote.map((weight) => weight * (1 - rate * decay));
  const lookBias = network.lookBias.slice();
  const voteBias = network.voteBias.slice();
  const step = rate / batch.length;
  let error = 0;
  for (const { drawing, answer } of batch) {
    const thought = think(network, drawing);
    error += getError(thought.odds, answer) / batch.length;
    const blame = getBlame(network, thought, answer);
    for (let c = 0; c < CLASSES; c += 1) {
      voteBias[c] -= step * blame.answers[c];
      for (let n = 0; n < NEURONS; n += 1) vote[c * NEURONS + n] -= step * blame.answers[c] * thought.neurons[n];
    }
    for (let n = 0; n < NEURONS; n += 1) {
      const push = step * blame.neurons[n];
      const row = n * INPUTS;
      lookBias[n] -= push;
      for (let i = 0; i < INPUTS; i += 1) look[row + i] -= push * drawing[i];
    }
  }
  return { network: { look, lookBias, vote, voteBias }, error };
}

/** Backpropagation one layer further than usual: how the error changes with every bit of ink. */
export function getInkSlope(network: Network, drawing: Drawing, answer: number): Float32Array {
  const blame = getBlame(network, think(network, drawing), answer).neurons;
  const slope = new Float32Array(INPUTS);
  for (let n = 0; n < NEURONS; n += 1) {
    for (let i = 0; i < INPUTS; i += 1) slope[i] += blame[n] * network.look[n * INPUTS + i];
  }
  return slope;
}
