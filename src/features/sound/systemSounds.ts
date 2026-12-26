import { getSystemLoudness } from '@/features/settings/useSettings';
import { Synth } from './synth';

/** One key for the whole OS (D major pentatonic), so sounds that overlap still fit together. */
const NOTE = { D4: 294, A4: 440, D5: 587, E5: 659, FS5: 740, A5: 880, D6: 1175 } as const;
/** Long enough to take away the click at the start of a note */
const SOFT = 0.008;

const synth = new Synth(0);

function glide(from: number, to: number, seconds: number, gain: number): void {
  synth.tone({ type: 'sine', from, to, seconds, gain, attack: SOFT });
}

function notes(pitches: readonly number[], { gap, seconds, gain }: { gap: number; seconds: number; gain: number }): void {
  pitches.forEach((from, index) => synth.tone({ type: 'triangle', from, at: index * gap, seconds, gain, attack: SOFT }));
}

const SOUNDS = {
  signIn: () => {
    notes([NOTE.D4, NOTE.A4, NOTE.D5, NOTE.FS5, NOTE.A5], { gap: 0.09, seconds: 0.9, gain: 0.13 });
    synth.tone({ type: 'sine', from: NOTE.D4 / 2, seconds: 1.4, gain: 0.16, attack: 0.05 });
  },
  shutDown: () => notes([NOTE.A5, NOTE.FS5, NOTE.D5, NOTE.A4, NOTE.D4], { gap: 0.13, seconds: 0.6, gain: 0.13 }),
  turnOn: () => {
    synth.noise({ pitch: 1400, seconds: 0.04, gain: 0.25 });
    synth.tone({ type: 'sine', from: 70, to: NOTE.D4, seconds: 0.5, gain: 0.25, attack: 0.03 });
  },
  open: () => glide(NOTE.A4, NOTE.A5, 0.13, 0.15),
  close: () => glide(NOTE.FS5, NOTE.D4, 0.12, 0.14),
  grow: () => glide(NOTE.D4, NOTE.D5, 0.17, 0.15),
  shrink: () => glide(NOTE.D5, NOTE.D4, 0.17, 0.15),
  /** Before something that ends or removes work */
  ask: () => notes([NOTE.D5, NOTE.A4], { gap: 0.13, seconds: 0.3, gain: 0.2 }),
  error: () => [0, 0.13].forEach((at) => synth.tone({ type: 'square', from: 147, at, seconds: 0.11, gain: 0.12, attack: SOFT })),
  tick: () => synth.tone({ type: 'sine', from: NOTE.D6, seconds: 0.05, gain: 0.12, attack: 0.002 }),
  key: () => {
    synth.noise({ pitch: 2400, seconds: 0.025, gain: 0.16 });
    synth.tone({ type: 'sine', from: NOTE.A4, to: 330, seconds: 0.04, gain: 0.1, attack: 0.002 });
  },
  result: () => notes([NOTE.A5, NOTE.D6], { gap: 0.06, seconds: 0.18, gain: 0.12 }),
  throwAway: () => {
    synth.noise({ pitch: 1800, seconds: 0.12, gain: 0.25 });
    synth.tone({ type: 'sine', from: 180, to: 70, at: 0.08, seconds: 0.15, gain: 0.3, attack: 0.004 });
  },
  /** Paper being crumpled */
  emptyTrash: () => [0, 0.07, 0.12, 0.2, 0.26, 0.35].forEach((at, index) => synth.noise({ pitch: 3200 - index * 350, at, seconds: 0.09, gain: 0.26 })),
  bringBack: () => notes([NOTE.D5, NOTE.A5], { gap: 0.07, seconds: 0.2, gain: 0.14 }),
  sent: () => glide(NOTE.D5, NOTE.D6, 0.1, 0.16),
  received: () => notes([NOTE.A5, NOTE.E5, NOTE.A5], { gap: 0.08, seconds: 0.24, gain: 0.13 }),
  posted: () => notes([NOTE.D5, NOTE.FS5, NOTE.A5, NOTE.D6], { gap: 0.07, seconds: 0.35, gain: 0.13 }),
} satisfies Record<string, () => void>;

export type SystemSound = keyof typeof SOUNDS;
export const SYSTEM_SOUNDS = Object.keys(SOUNDS) as readonly SystemSound[];

/** Follows the volume in the Control Panel. Browsers allow sound only after a click or a key, so never call it at page load. */
export function playSound(sound: SystemSound): void {
  synth.setLoudness(getSystemLoudness());
  if (synth.wake()) SOUNDS[sound]();
}
