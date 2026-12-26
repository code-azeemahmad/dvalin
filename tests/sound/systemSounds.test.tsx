import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CalculatorApp } from '@/components/applications/CalculatorApp';
import { SoundSection } from '@/components/applications/control-panel/SoundSection';
import { useWindowManager, WindowProvider } from '@/features/desktop/WindowContext';
import { createMessageStore, ANSWER_MS } from '@/features/messages/messageStore';
import { CONVERSATIONS } from '@/features/messages/conversations';
import { useSettings } from '@/features/settings/useSettings';
import type { SystemSound } from '@/features/sound/systemSounds';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const makeParam = () => ({ value: 0, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() });
const makeNode = () => ({ connect: vi.fn(), start: vi.fn(), stop: vi.fn(), gain: makeParam(), frequency: makeParam(), type: '', buffer: null });
type FakeNode = ReturnType<typeof makeNode>;
const opened: FakeContext[] = [];

class FakeContext {
  currentTime = 0;
  sampleRate = 8000;
  state = 'running';
  destination = {};
  sources: FakeNode[] = [];
  gains: FakeNode[] = [];
  resume = vi.fn().mockResolvedValue(undefined);
  constructor() { opened.push(this); }
  private add(list: FakeNode[]): FakeNode { const node = makeNode(); list.push(node); return node; }
  createGain = () => this.add(this.gains);
  createOscillator = () => this.add(this.sources);
  createBufferSource = () => this.add(this.sources);
  createBiquadFilter = () => makeNode();
  createBuffer = (_: number, length: number) => ({ getChannelData: () => new Float32Array(length) });
}

let root: Root;
let container: HTMLDivElement;
let settings: ReturnType<typeof useSettings>;
let manager: ReturnType<typeof useWindowManager>;
const Probe = () => { settings = useSettings(); return null; };
const Windows = () => { manager = useWindowManager(); return null; };
const show = (content: React.ReactNode): void => act(() => root.render(<><Probe />{content}</>));
const press = (name: string): void =>
  act(() => Array.from(container.querySelectorAll('button')).find((b) => (b.getAttribute('aria-label') ?? b.textContent) === name)!.click());

/** How many sources were started. The app keeps one output for all tests; tests about the output load fresh modules. */
const count = (): number => opened.reduce((sum, { sources }) => sum + sources.length, 0);
const heard = (work: () => void): number => { const before = count(); work(); return count() - before; };

beforeEach(() => {
  window.localStorage.clear();
  vi.stubGlobal('AudioContext', FakeContext);
  container = document.createElement('div');
  root = createRoot(container);
  show(null);
  act(() => settings.resetSettings());
});
afterEach(() => {
  act(() => root.unmount());
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('opens the output with the first sound and only once, and every sound ends', async () => {
  vi.resetModules();
  opened.length = 0;
  const { playSound, SYSTEM_SOUNDS } = await import('@/features/sound/systemSounds');
  expect(opened).toHaveLength(0);
  for (const sound of SYSTEM_SOUNDS as readonly SystemSound[]) expect(heard(() => playSound(sound)), sound).toBeGreaterThan(0);
  expect(opened).toHaveLength(1);
  for (const source of opened[0].sources) expect(source.stop).toHaveBeenCalled();
});

it('does nothing where the browser has no sound', async () => {
  vi.resetModules();
  vi.stubGlobal('AudioContext', undefined);
  const { playSound } = await import('@/features/sound/systemSounds');
  expect(() => playSound('open')).not.toThrow();
});

it('plays for opening, minimizing and bringing back a window, not for bringing it to the front', () => {
  show(<WindowProvider><Windows /></WindowProvider>);
  let id = '';
  expect(heard(() => act(() => { id = manager.openWindow('calculator'); }))).toBeGreaterThan(0);
  expect(heard(() => act(() => { manager.openWindow('calculator'); }))).toBe(0);
  expect(heard(() => act(() => manager.focusWindow(id)))).toBe(0);
  expect(heard(() => act(() => manager.minimizeWindow(id)))).toBeGreaterThan(0);
  expect(heard(() => act(() => { manager.openWindow('calculator'); }))).toBeGreaterThan(0);
  expect(heard(() => act(() => { manager.openWindow('no-such-app'); }))).toBe(0);
});

it('is silent when muted, and when only the system sounds are off', () => {
  show(<CalculatorApp />);
  expect(heard(() => press('7'))).toBeGreaterThan(0);
  act(() => settings.setIsMuted(true));
  expect(heard(() => press('7'))).toBe(0);
  act(() => { settings.setIsMuted(false); settings.setHasSystemSounds(false); });
  expect(heard(() => press('7'))).toBe(0);
});

it('can be turned off in the Control Panel, and answers when it is turned on again', () => {
  show(<SoundSection />);
  expect(heard(() => press('Turn system sounds off'))).toBe(0);
  expect(settings.settings).toMatchObject({ hasSystemSounds: false, isMuted: false });
  expect(heard(() => press('Turn system sounds on'))).toBeGreaterThan(0);
});

it('plays when a message is sent and again when the answer arrives', () => {
  vi.useFakeTimers();
  const store = createMessageStore(CONVERSATIONS, window.localStorage);
  const { id } = CONVERSATIONS[0];
  expect(heard(() => store.send(id, '   '))).toBe(0);
  expect(heard(() => store.send(id, 'Hello'))).toBeGreaterThan(0);
  expect(heard(() => vi.advanceTimersByTime(ANSWER_MS))).toBeGreaterThan(0);
});
