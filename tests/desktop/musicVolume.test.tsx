import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { MusicPlayerApp } from '@/components/applications/MusicPlayerApp';
import { useSettings } from '@/features/settings/useSettings';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const param = () => ({ value: 1, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() });
const destination = { name: 'speakers' };
interface FakeGain {
  gain: ReturnType<typeof param>;
  connect: ReturnType<typeof vi.fn>;
}
const gains: FakeGain[] = [];

class FakeAudioContext {
  state = 'running';
  sampleRate = 48_000;
  currentTime = 0;
  destination = destination;
  createGain(): FakeGain {
    const node: FakeGain = { gain: param(), connect: vi.fn() };
    gains.push(node);
    return node;
  }
  createOscillator() {
    return { type: '', frequency: param(), detune: param(), connect: vi.fn(), start: vi.fn(), stop: vi.fn() };
  }
  createAnalyser() {
    return { fftSize: 0, frequencyBinCount: 0, context: this, connect: vi.fn(), getByteFrequencyData: vi.fn() };
  }
  createBiquadFilter() {
    return { type: '', frequency: param(), Q: param(), connect: vi.fn() };
  }
  close = () => Promise.resolve();
  resume = () => Promise.resolve();
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('AudioContext', FakeAudioContext);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('plays through one volume control that follows the Control Panel setting', () => {
  let settings!: ReturnType<typeof useSettings>;
  const Probe = () => {
    settings = useSettings();
    return null;
  };
  const container = document.createElement('div');
  const root = createRoot(container);
  act(() => root.render(<><Probe /><MusicPlayerApp /></>));
  act(() => settings.setVolume(30));
  const play = container.querySelector<HTMLButtonElement>('button[aria-label="Play"]')!;
  act(() => play.click());
  act(() => { vi.advanceTimersByTime(1500); });

  const toSpeakers = gains.filter((g) => g.connect.mock.calls.some(([target]) => target === destination));
  expect(gains.length).toBeGreaterThan(1);
  expect(toSpeakers).toHaveLength(1);
  expect(toSpeakers[0].gain.value).toBeCloseTo(0.3);

  act(() => settings.setIsMuted(true));
  expect(toSpeakers[0].gain.value).toBe(0);
  act(() => { settings.setIsMuted(false); });
  act(() => settings.setVolume(65));
  expect(toSpeakers[0].gain.value).toBeCloseTo(0.65);
  act(() => { settings.resetSettings(); root.unmount(); });
});
