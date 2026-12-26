import { Synth } from '@/features/sound/synth';
import { TICK_MS, TICKS } from './balance';
import type { MineEvent, MineEventKind } from './events';
import type { Tile } from './types';

/** From dull to bright: a better gem sounds higher and longer. */
const GEM_NOTES: Partial<Record<Tile, readonly number[]>> = {
  copper: [659, 880], silver: [784, 1047, 1319], ruby: [880, 1109, 1319, 1760], mithril: [1047, 1319, 1568, 2093, 2637],
};

/** Short sounds made on the spot. Nothing is opened until the first one is needed, which is after a key or a click. */
export class MineSounds {
  private readonly synth: Synth;

  constructor(loudness: number) {
    this.synth = new Synth(loudness);
  }

  /** From 0 to 1 */
  setLoudness(loudness: number): void {
    this.synth.setLoudness(loudness);
  }

  play(events: readonly MineEvent[]): void {
    if (events.length === 0 || !this.synth.wake()) return;
    for (const event of events) this.players[event.kind](event);
  }

  close(): void {
    this.synth.close();
  }

  private readonly players: Readonly<Record<MineEventKind, (event: MineEvent) => void>> = {
    dug: () => this.synth.noise({ pitch: 700 + Math.random() * 300, seconds: 0.09, gain: 0.5 }),
    chipped: () => {
      this.synth.tone({ type: 'square', from: 1500 + Math.random() * 300, to: 700, seconds: 0.05, gain: 0.07 });
      this.synth.noise({ pitch: 2600, seconds: 0.06, gain: 0.3 });
    },
    found: ({ tile }) => (GEM_NOTES[tile] ?? []).forEach((from, index) => this.synth.tone({ type: 'triangle', from, at: index * 0.065, seconds: 0.22, gain: 0.22 })),
    oil: () => [330, 440, 587].forEach((from, index) => this.synth.tone({ type: 'sine', from, to: from * 1.3, at: index * 0.08, seconds: 0.14, gain: 0.28 })),
    loosened: () => [0, 1, 2].forEach((index) => this.synth.noise({ pitch: 260, at: (index * TICKS.shake * TICK_MS) / 3000, seconds: 0.12, gain: 0.55 })),
    landed: () => {
      this.synth.tone({ type: 'sine', from: 120, to: 40, seconds: 0.25, gain: 0.7 });
      this.synth.noise({ pitch: 420, seconds: 0.22, gain: 0.6 });
    },
    dim: () => [0, 0.16].forEach((at) => this.synth.tone({ type: 'sine', from: 392, to: 330, at, seconds: 0.13, gain: 0.3 })),
    lost: ({ tile }) => {
      if (tile === 'lava') this.synth.noise({ pitch: 1800, seconds: 0.7, gain: 0.45 });
      [330, 262, 196, 131].forEach((from, index) => this.synth.tone({ type: 'triangle', from, at: 0.08 + index * 0.14, seconds: 0.26, gain: 0.3 }));
    },
    banked: () => [523, 659, 784, 1047, 784, 1047].forEach((from, index) => this.synth.tone({ type: 'triangle', from, at: index * 0.09, seconds: index === 5 ? 0.5 : 0.14, gain: 0.25 })),
  };
}
