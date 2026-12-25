import type { MusicGenre } from './tracks';

type Instrument = (ctx: AudioContext, output: AudioNode, freq: number, bassFreq: number) => void;

const playChiptune: Instrument = (ctx, output, freq, bassFreq) => {
  const now = ctx.currentTime;
  // Classic 8-bit square wave with staccato attack
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.06, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
  osc.connect(gain);
  gain.connect(output);
  osc.start(now);
  osc.stop(now + 0.18);

  // Punchy square sub-bass
  const bass = ctx.createOscillator();
  const bassGain = ctx.createGain();
  bass.type = 'triangle';
  bass.frequency.setValueAtTime(bassFreq, now);
  bassGain.gain.setValueAtTime(0.08, now);
  bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
  bass.connect(bassGain);
  bassGain.connect(output);
  bass.start(now);
  bass.stop(now + 0.24);
};

const playSynthwave: Instrument = (ctx, output, freq, bassFreq) => {
  const now = ctx.currentTime;
  // Warm filtered sawtooth wave with slow decay
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(freq, now);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(800, now);
  filter.frequency.exponentialRampToValueAtTime(300, now + 0.4);

  gain.gain.setValueAtTime(0.05, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(output);
  osc.start(now);
  osc.stop(now + 0.45);

  // Deep sub-bass drone
  const sub = ctx.createOscillator();
  const subGain = ctx.createGain();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(bassFreq, now);
  subGain.gain.setValueAtTime(0.1, now);
  subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
  sub.connect(subGain);
  subGain.connect(output);
  sub.start(now);
  sub.stop(now + 0.5);
};

const playAmbient: Instrument = (ctx, output, freq) => {
  const now = ctx.currentTime;
  // Pure sine wave with celestial bell decay
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.08, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
  osc.connect(gain);
  gain.connect(output);
  osc.start(now);
  osc.stop(now + 0.6);

  // Harmonic shimmer (+1 octave)
  const harm = ctx.createOscillator();
  const harmGain = ctx.createGain();
  harm.type = 'sine';
  harm.frequency.setValueAtTime(freq * 2, now);
  harmGain.gain.setValueAtTime(0.02, now);
  harmGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
  harm.connect(harmGain);
  harmGain.connect(output);
  harm.start(now);
  harm.stop(now + 0.4);
};

const playFunk: Instrument = (ctx, output, freq, bassFreq) => {
  const now = ctx.currentTime;
  // Syncopated slap bass and punchy lead
  const lead = ctx.createOscillator();
  const leadGain = ctx.createGain();
  lead.type = 'triangle';
  lead.frequency.setValueAtTime(freq, now);
  leadGain.gain.setValueAtTime(0.09, now);
  leadGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
  lead.connect(leadGain);
  leadGain.connect(output);
  lead.start(now);
  lead.stop(now + 0.16);

  // Funky square bass
  const bass = ctx.createOscillator();
  const bassGain = ctx.createGain();
  bass.type = 'square';
  bass.frequency.setValueAtTime(bassFreq, now);
  bassGain.gain.setValueAtTime(0.07, now);
  bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
  bass.connect(bassGain);
  bassGain.connect(output);
  bass.start(now);
  bass.stop(now + 0.2);
};

const playArcade: Instrument = (ctx, output, freq) => {
  const now = ctx.currentTime;
  // Fast aggressive saw lead
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.07, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
  osc.connect(gain);
  gain.connect(output);
  osc.start(now);
  osc.stop(now + 0.12);

  // Punchy arcade kick/pulse
  const kick = ctx.createOscillator();
  const kickGain = ctx.createGain();
  kick.type = 'triangle';
  kick.frequency.setValueAtTime(140, now);
  kick.frequency.exponentialRampToValueAtTime(40, now + 0.1);
  kickGain.gain.setValueAtTime(0.12, now);
  kickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
  kick.connect(kickGain);
  kickGain.connect(output);
  kick.start(now);
  kick.stop(now + 0.1);
};

const playJazz: Instrument = (ctx, output, freq, bassFreq) => {
  const now = ctx.currentTime;
  // Warm jazz guitar / electric piano tone
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, now);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1200, now);

  gain.gain.setValueAtTime(0.08, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(output);
  osc.start(now);
  osc.stop(now + 0.35);

  // Soft upright bass
  const bass = ctx.createOscillator();
  const bassGain = ctx.createGain();
  bass.type = 'sine';
  bass.frequency.setValueAtTime(bassFreq, now);
  bassGain.gain.setValueAtTime(0.09, now);
  bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
  bass.connect(bassGain);
  bassGain.connect(output);
  bass.start(now);
  bass.stop(now + 0.38);
};

/** Each genre has its own sound: a lead for the melody note and a bass or beat under it. */
export const INSTRUMENTS: Record<MusicGenre, Instrument> = {
  chiptune: playChiptune,
  synthwave: playSynthwave,
  ambient: playAmbient,
  funk: playFunk,
  arcade: playArcade,
  jazz: playJazz,
};
