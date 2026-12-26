import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { MineEvent, MineEventKind } from '@/features/mine/events';
import { MineSounds } from '@/features/mine/sounds';

const event = (kind: MineEventKind): MineEvent => ({ kind, x: 0, y: 0, tile: 'ruby' });
const opened: FakeContext[] = [];
const makeParam = () => ({ value: 0, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() });
const makeNode = () => ({ connect: vi.fn(), start: vi.fn(), stop: vi.fn(), gain: makeParam(), frequency: makeParam(), type: '', buffer: null });

class FakeContext {
  currentTime = 0;
  sampleRate = 8000;
  state = 'running';
  destination = {};
  sources: ReturnType<typeof makeNode>[] = [];
  gains: ReturnType<typeof makeNode>[] = [];
  close = vi.fn().mockResolvedValue(undefined);
  resume = vi.fn().mockResolvedValue(undefined);
  constructor() { opened.push(this); }
  private add(list: ReturnType<typeof makeNode>[]) { const node = makeNode(); list.push(node); return node; }
  createGain = () => this.add(this.gains);
  createOscillator = () => this.add(this.sources);
  createBufferSource = () => this.add(this.sources);
  createBiquadFilter = () => makeNode();
  createBuffer = (_: number, length: number) => ({ getChannelData: () => new Float32Array(length) });
}

beforeEach(() => {
  opened.length = 0;
  vi.stubGlobal('AudioContext', FakeContext);
});
afterEach(() => vi.unstubAllGlobals());

it('opens the sound only when there is something to hear, and once', () => {
  const sounds = new MineSounds(0.8);
  expect(opened).toHaveLength(0);
  sounds.play([event('dug')]);
  sounds.play([event('found')]);
  expect(opened).toHaveLength(1);
  expect(opened[0].gains[0].gain.value).toBe(0.8);
});

it.each<MineEventKind>(['dug', 'chipped', 'found', 'oil', 'loosened', 'landed', 'dim', 'lost', 'banked'])('has a sound for %s that ends', (kind) => {
  new MineSounds(1).play([event(kind)]);
  expect(opened[0].sources.length).toBeGreaterThan(0);
  for (const source of opened[0].sources) expect(source.stop).toHaveBeenCalled();
});

it('follows the volume, and is silent when muted', () => {
  const sounds = new MineSounds(0);
  sounds.play([event('dug')]);
  expect(opened).toHaveLength(0);
  sounds.setLoudness(0.5);
  sounds.play([event('dug')]);
  sounds.setLoudness(0.2);
  expect(opened[0].gains[0].gain.value).toBe(0.2);
});

it('closes, and does nothing where there is no sound', () => {
  const sounds = new MineSounds(1);
  sounds.play([event('dug')]);
  sounds.close();
  expect(opened[0].close).toHaveBeenCalled();
  vi.stubGlobal('AudioContext', undefined);
  expect(() => new MineSounds(1).play([event('dug')])).not.toThrow();
});
