import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { MineApp } from '@/components/applications/MineApp';
import { BEST_HAUL_KEY } from '@/features/mine/bestHaul';
import { makeRow } from '@/features/mine/terrain';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock('@/features/mine/terrain', () => ({
  // Copper straight below the start; earth everywhere else
  makeRow: vi.fn((_: number, y: number) => Array(24).fill(y === 0 ? 'open' : y === 1 ? 'copper' : 'earth')),
}));

let container: HTMLDivElement;
let root: Root;
const render = (isActive = true): void => act(() => root.render(<MineApp isActive={isActive} />));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
  window.localStorage.clear();
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
  render();
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.useRealTimers();
});

const app = (): HTMLElement => container.querySelector('[data-window-focus]')!;
const pass = (ms: number): void => act(() => { vi.advanceTimersByTime(ms); });
const key = (type: 'keydown' | 'keyup', name: string, options: KeyboardEventInit = {}): KeyboardEvent => {
  const event = new KeyboardEvent(type, { key: name, bubbles: true, cancelable: true, ...options });
  act(() => { app().dispatchEvent(event); });
  return event;
};
const hold = (name: string, ms: number): void => {
  key('keydown', name);
  pass(ms);
  key('keyup', name);
  pass(400);
};
const button = (label: string): HTMLButtonElement | undefined => Array.from(container.querySelectorAll('button')).find((el) => el.textContent === label);
const read = (id: string): string | null | undefined => container.querySelector(`[data-testid="mine-${id}"]`)?.textContent;
const start = (): void => {
  act(() => app().focus());
  key('keydown', 'Enter');
};

it('waits for the player before the first run', () => {
  expect(button('Start digging')).toBeDefined();
  pass(2000);
  expect(read('depth')).toBe('0 m');
});

it('plays a run: dig, collect, climb out, bank, and again', () => {
  start();
  hold('ArrowDown', 300);
  expect(read('haul')).toBe('10');
  hold('ArrowDown', 100);
  expect(read('depth')).not.toBe('0 m');
  hold('ArrowUp', 1200);
  expect(read('depth')).toBe('0 m');
  key('keydown', 'Enter');
  expect(container.textContent).toContain('best haul');
  expect(JSON.parse(window.localStorage.getItem(BEST_HAUL_KEY)!)).toEqual({ best: 10 });
  expect(read('best')).toBe('10');
  key('keydown', 'Enter');
  expect(read('haul')).toBe('0');
});

it('takes short taps, WASD, and leaves shortcuts to the browser', () => {
  start();
  key('keydown', 's');
  key('keyup', 's');
  pass(500);
  expect(read('haul')).toBe('10');
  expect(key('keydown', 'ArrowDown').defaultPrevented).toBe(true);
  expect(key('keydown', 'd', { ctrlKey: true }).defaultPrevented).toBe(false);
});

it('pauses and goes on with a key or a button', () => {
  start();
  key('keydown', 'p');
  expect(button('Keep digging')).toBeDefined();
  const light = read('light');
  pass(3000);
  expect(read('light')).toBe(light);
  key('keydown', ' ');
  expect(button('Keep digging')).toBeUndefined();
  act(() => container.querySelector<HTMLButtonElement>('button[aria-label="Pause"]')!.click());
  act(() => button('Keep digging')!.click());
  expect(button('Keep digging')).toBeUndefined();
  expect(document.activeElement).toBe(app());
});

it.each([
  ['its window is left or put away', () => render(false)],
  ['the page loses the keyboard', () => act(() => { window.dispatchEvent(new Event('blur')); })],
  ['the keyboard goes elsewhere on the desktop', () => act(() => app().blur())],
])('pauses when %s, forgets held keys, and does not go on by itself', (_, leave) => {
  start();
  key('keydown', 'ArrowDown');
  leave();
  render(true);
  pass(2000);
  expect(button('Keep digging')).toBeDefined();
  expect(read('haul')).toBe('0');
  act(() => button('Keep digging')!.click());
  pass(2000);
  expect(read('haul')).toBe('0');
});

it('asks for no more pictures once it is paused or closed', () => {
  start();
  pass(100);
  key('keydown', 'p');
  expect(vi.getTimerCount()).toBe(0);
  key('keydown', 'p');
  expect(vi.getTimerCount()).toBeGreaterThan(0);
  act(() => root.render(<p />));
  expect(vi.getTimerCount()).toBe(0);
});

it('says how a run was lost', () => {
  vi.mocked(makeRow).mockImplementation((_, y) => Array(24).fill(y === 0 ? 'open' : 'lava'));
  act(() => root.render(<MineApp key="another mine" isActive />));
  start();
  key('keydown', 'ArrowDown');
  pass(200);
  expect(button('Dig again')).toBeUndefined(); // First a look at what happened
  pass(1000);
  expect(container.querySelector('[role="status"]')!.textContent).toMatch(/lava/i);
  expect(vi.getTimerCount()).toBe(0);
  expect(button('Dig again')).toBeDefined();
  expect(window.localStorage.getItem(BEST_HAUL_KEY)).toBeNull();
});

it('shows the message at once to people who asked for less movement', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  vi.mocked(makeRow).mockImplementation((_, y) => Array(24).fill(y === 0 ? 'open' : 'lava'));
  act(() => root.render(<MineApp key="still" isActive />));
  start();
  key('keydown', 'ArrowDown');
  pass(150);
  expect(button('Dig again')).toBeDefined();
  vi.unstubAllGlobals();
});

it('ends a lost run that is left before its message came', () => {
  vi.mocked(makeRow).mockImplementation((_, y) => Array(24).fill(y === 0 ? 'open' : 'lava'));
  act(() => root.render(<MineApp key="left" isActive />));
  start();
  key('keydown', 'ArrowDown');
  pass(200);
  act(() => root.render(<MineApp key="left" isActive={false} />));
  expect(button('Keep digging')).toBeUndefined();
  expect(button('Dig again')).toBeDefined();
});
