import { TICK_MS, TICKS } from './balance';
import type { MineEvent, MineEventKind } from './events';
import type { Tile } from './types';

interface Output {
  ctx: AudioContext;
  volume: GainNode;
}

interface Tone {
  type: OscillatorType;
  from: number;
  to?: number;
  /** Seconds from now */
  at?: number;
  seconds: number;
  gain: number;
}

interface Noise {
  /** Everything above this pitch is taken away */
  pitch: number;
  at?: number;
  seconds: number;
  gain: number;
}

const SILENCE = 0.0001;
const NOISE_SECONDS = 1;

/** From dull to bright: a better gem sounds higher and longer. */
const GEM_NOTES: Partial<Record<Tile, readonly number[]>> = {
  copper: [659, 880], silver: [784, 1047, 1319], ruby: [880, 1109, 1319, 1760], mithril: [1047, 1319, 1568, 2093, 2637],
};

function openOutput(loudness: number): Output | null {
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  const ctx = new AudioCtx();
  const volume = ctx.createGain();
  volume.gain.value = loudness;
  volume.connect(ctx.destination);
  return { ctx, volume };
}

/** Short sounds made on the spot. Nothing is opened until the first one is needed, which is after a key or a click. */
export class MineSounds {
  private output: Output | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  constructor(private loudness: number) {}

  /** From 0 to 1 */
  setLoudness(loudness: number): void {
    this.loudness = loudness;
    if (this.output) this.output.volume.gain.value = loudness;
  }

  play(events: readonly MineEvent[]): void {
    if (events.length === 0 || this.loudness === 0) return;
    this.output ??= openOutput(this.loudness);
    if (!this.output) return;
    if (this.output.ctx.state === 'suspended') void this.output.ctx.resume().catch(() => undefined); // Tried again with the next sound
    for (const event of events) this.players[event.kind](event);
  }

  close(): void {
    void this.output?.ctx.close().catch(() => undefined); // Already closed
    this.output = null;
    this.noiseBuffer = null;
  }

  private readonly players: Readonly<Record<MineEventKind, (event: MineEvent) => void>> = {
    dug: () => this.noise({ pitch: 700 + Math.random() * 300, seconds: 0.09, gain: 0.5 }),
    chipped: () => {
      this.tone({ type: 'square', from: 1500 + Math.random() * 300, to: 700, seconds: 0.05, gain: 0.07 });
      this.noise({ pitch: 2600, seconds: 0.06, gain: 0.3 });
    },
    found: ({ tile }) => (GEM_NOTES[tile] ?? []).forEach((from, index) => this.tone({ type: 'triangle', from, at: index * 0.065, seconds: 0.22, gain: 0.22 })),
    oil: () => [330, 440, 587].forEach((from, index) => this.tone({ type: 'sine', from, to: from * 1.3, at: index * 0.08, seconds: 0.14, gain: 0.28 })),
    loosened: () => [0, 1, 2].forEach((index) => this.noise({ pitch: 260, at: (index * TICKS.shake * TICK_MS) / 3000, seconds: 0.12, gain: 0.55 })),
    landed: () => {
      this.tone({ type: 'sine', from: 120, to: 40, seconds: 0.25, gain: 0.7 });
      this.noise({ pitch: 420, seconds: 0.22, gain: 0.6 });
    },
    dim: () => [0, 0.16].forEach((at) => this.tone({ type: 'sine', from: 392, to: 330, at, seconds: 0.13, gain: 0.3 })),
    lost: ({ tile }) => {
      if (tile === 'lava') this.noise({ pitch: 1800, seconds: 0.7, gain: 0.45 });
      [330, 262, 196, 131].forEach((from, index) => this.tone({ type: 'triangle', from, at: 0.08 + index * 0.14, seconds: 0.26, gain: 0.3 }));
    },
    banked: () => [523, 659, 784, 1047, 784, 1047].forEach((from, index) => this.tone({ type: 'triangle', from, at: index * 0.09, seconds: index === 5 ? 0.5 : 0.14, gain: 0.25 })),
  };

  /** A sound that starts at once and fades out */
  private fade(ctx: AudioContext, volume: GainNode, start: number, seconds: number, gain: number): GainNode {
    const node = ctx.createGain();
    node.gain.setValueAtTime(gain, start);
    node.gain.exponentialRampToValueAtTime(SILENCE, start + seconds);
    node.connect(volume);
    return node;
  }

  private tone({ type, from, to = from, at = 0, seconds, gain }: Tone): void {
    if (!this.output) return;
    const { ctx, volume } = this.output;
    const start = ctx.currentTime + at;
    const source = ctx.createOscillator();
    source.type = type;
    source.frequency.setValueAtTime(from, start);
    source.frequency.exponentialRampToValueAtTime(to, start + seconds);
    source.connect(this.fade(ctx, volume, start, seconds, gain));
    source.start(start);
    source.stop(start + seconds);
  }

  private noise({ pitch, at = 0, seconds, gain }: Noise): void {
    if (!this.output) return;
    const { ctx, volume } = this.output;
    const start = ctx.currentTime + at;
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer ??= makeNoise(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = pitch;
    source.connect(filter);
    filter.connect(this.fade(ctx, volume, start, seconds, gain));
    source.start(start);
    source.stop(start + seconds);
  }
}

function makeNoise(ctx: AudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * NOISE_SECONDS, ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let index = 0; index < samples.length; index += 1) samples[index] = Math.random() * 2 - 1;
  return buffer;
}
