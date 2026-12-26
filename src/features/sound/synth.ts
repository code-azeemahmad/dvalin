export interface Tone {
  type: OscillatorType;
  from: number;
  to?: number;
  /** Seconds from now */
  at?: number;
  seconds: number;
  gain: number;
  /** Seconds until it is at its loudest; without it the sound starts at once */
  attack?: number;
}

export interface Noise {
  /** Everything above this pitch is taken away */
  pitch: number;
  at?: number;
  seconds: number;
  gain: number;
}

interface Output {
  ctx: AudioContext;
  volume: GainNode;
}

const SILENCE = 0.0001;
const NOISE_SECONDS = 1;

function openOutput(loudness: number): Output | null {
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  const ctx = new AudioCtx();
  const volume = ctx.createGain();
  volume.gain.value = loudness;
  volume.connect(ctx.destination);
  return { ctx, volume };
}

function makeNoise(ctx: AudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * NOISE_SECONDS, ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let index = 0; index < samples.length; index += 1) samples[index] = Math.random() * 2 - 1;
  return buffer;
}

/** Makes short sounds on the spot, without sound files. */
export class Synth {
  private output: Output | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  constructor(private loudness: number) {}

  /** From 0 to 1 */
  setLoudness(loudness: number): void {
    this.loudness = loudness;
    if (this.output) this.output.volume.gain.value = loudness;
  }

  /** Call before a sound. False when nothing would be heard; nothing is opened until then. */
  wake(): boolean {
    if (this.loudness === 0) return false;
    this.output ??= openOutput(this.loudness);
    if (!this.output) return false;
    if (this.output.ctx.state === 'suspended') void this.output.ctx.resume().catch(() => undefined); // Tried again with the next sound
    return true;
  }

  close(): void {
    void this.output?.ctx.close().catch(() => undefined); // Already closed
    this.output = null;
    this.noiseBuffer = null;
  }

  tone({ type, from, to = from, at = 0, seconds, gain, attack = 0 }: Tone): void {
    if (!this.output) return;
    const { ctx, volume } = this.output;
    const start = ctx.currentTime + at;
    const source = ctx.createOscillator();
    source.type = type;
    source.frequency.setValueAtTime(from, start);
    source.frequency.exponentialRampToValueAtTime(to, start + seconds);
    source.connect(this.fade(ctx, volume, { start, seconds, gain, attack }));
    source.start(start);
    source.stop(start + seconds);
  }

  noise({ pitch, at = 0, seconds, gain }: Noise): void {
    if (!this.output) return;
    const { ctx, volume } = this.output;
    const start = ctx.currentTime + at;
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer ??= makeNoise(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = pitch;
    source.connect(filter);
    filter.connect(this.fade(ctx, volume, { start, seconds, gain, attack: 0 }));
    source.start(start);
    source.stop(start + seconds);
  }

  private fade(ctx: AudioContext, volume: GainNode, { start, seconds, gain, attack }: { start: number; seconds: number; gain: number; attack: number }): GainNode {
    const node = ctx.createGain();
    node.gain.setValueAtTime(attack > 0 ? SILENCE : gain, start);
    if (attack > 0) node.gain.exponentialRampToValueAtTime(gain, start + attack);
    node.gain.exponentialRampToValueAtTime(SILENCE, start + seconds);
    node.connect(volume);
    return node;
  }
}
