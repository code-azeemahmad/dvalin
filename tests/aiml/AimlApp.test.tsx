import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AimlApp } from '@/components/applications/AimlApp';
import { RetroDesktopIcons } from '@/components/retro/RetroDesktopIcons';
import { WindowProvider, useWindowManager } from '@/features/desktop/WindowContext';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let frames: Map<number, FrameRequestCallback>;

/** Runs animation frames until nothing asks for another. */
const finishFrames = (): void => {
  for (let i = 0; i < 1000 && frames.size > 0; i += 1) {
    const now = [...frames.values()];
    frames.clear();
    act(() => now.forEach((frame) => frame(0)));
  }
  expect(frames.size).toBe(0);
};
const button = (name: string): HTMLButtonElement => {
  const found = Array.from(container.querySelectorAll('button')).find((el) => (el.getAttribute('aria-label') ?? el.textContent) === name);
  if (!found) throw new Error(`No button "${name}"`);
  return found;
};
const click = (name: string): void => act(() => button(name).click());
const status = (): string => container.querySelector('[role="status"]')?.textContent ?? '';

beforeEach(() => {
  frames = new Map();
  let id = 0;
  vi.stubGlobal('requestAnimationFrame', (frame: FrameRequestCallback) => {
    id += 1;
    frames.set(id, frame);
    return id;
  });
  vi.stubGlobal('cancelAnimationFrame', (handle: number) => frames.delete(handle));
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

it('opens from an icon in the left column', () => {
  const Open = () => <output>{useWindowManager().windows.map(({ appId }) => appId).join()}</output>;
  act(() => root.render(<WindowProvider><RetroDesktopIcons /><Open /></WindowProvider>));
  expect(button('AIML').parentElement).toBe(button('Calculator').parentElement);
  click('AIML');
  expect(container.querySelector('output')?.textContent).toContain('aiml');
});

it('says that an untaught mind knows nothing', () => {
  act(() => root.render(<AimlApp />));
  expect(status()).toContain('6,243 random numbers');
  for (const page of ['2 Test', '3 Dream', '4 Fool']) {
    click(page);
    expect(container.textContent).toContain('has not been taught yet');
  }
});

it('learns, reads, dreams and is fooled', () => {
  act(() => root.render(<AimlApp />));
  click('Teach it');
  expect(button('Learning…').disabled).toBe(true);
  expect(button('3 Dream').disabled).toBe(true);
  finishFrames();
  expect(status()).toMatch(/It named (9\d|100|99\.9)% of 300/);

  click('2 Test');
  expect(status()).toContain('An empty sheet, and still it says');
  click('Torch');
  expect(status()).toMatch(/It reads Torch/);

  click('3 Dream');
  click('Day');
  expect(status()).toBe('Dreaming…');
  finishFrames();
  expect(status()).toContain('only what tells it apart from Gold and Torch');

  click('4 Fool');
  expect(status()).toContain('You still see Gold. It sees Day');
  const [take, see] = Array.from(container.querySelectorAll('[role="group"]'));
  act(() => take.querySelectorAll('button')[1].click());
  expect(see.querySelectorAll('button')[1].disabled).toBe(true);
  expect(status()).toContain('You still see Day. It sees Torch');

  click('1 Teach');
  click('Empty its mind');
  expect(status()).toContain('An empty mind');
}, 30_000);

it('waits for every sheet to be filled, and brings a rune back', () => {
  act(() => root.render(<AimlApp />));
  click('Clear Gold');
  expect(button('Teach it').disabled).toBe(true);
  expect(status()).toContain('One sheet is empty');
  click("Bring back Dvalin's rune 1");
  expect(button('Teach it').disabled).toBe(false);
});

it('takes ink from the pointer', () => {
  act(() => root.render(<AimlApp />));
  click('2 Test');
  const pad = container.querySelector<HTMLCanvasElement>('canvas[aria-label="A sheet to draw on"]')!;
  pad.getBoundingClientRect = () => ({ left: 0, top: 0, width: 160, height: 160 }) as DOMRect;
  const point = (type: string, clientX: number): void => act(() => { pad.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX, clientY: 80 })); });
  expect(button('Clear').disabled).toBe(true);
  point('pointermove', 20); // Not pressed
  expect(button('Clear').disabled).toBe(true);
  point('pointerdown', 40);
  point('pointermove', 120);
  point('pointerup', 120);
  expect(status()).toContain('It reads');
  click('Clear');
  expect(status()).toContain('An empty sheet');
});

it('stops learning when it is removed', () => {
  act(() => root.render(<AimlApp />));
  click('Teach it');
  act(() => root.render(<div />));
  expect(frames.size).toBe(0);
});
