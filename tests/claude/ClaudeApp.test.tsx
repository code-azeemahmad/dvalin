import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ClaudeApp } from '@/components/applications/ClaudeApp';
import { WindowProvider } from '@/features/desktop/WindowContext';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(620);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(440);
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
  act(() => root.render(<WindowProvider><ClaudeApp /></WindowProvider>));
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const pass = (ms: number): void => act(() => { vi.advanceTimersByTime(ms); });
const button = (label: string): HTMLButtonElement | null => document.querySelector(`button[aria-label="${label}"]`);
const picture = (): string => container.querySelector('canvas')!.getAttribute('aria-label')!;
const type = (text: string): void => {
  const input = container.querySelector('input')!;
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, text);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
};

it('builds what is typed, and its own name when nothing is', () => {
  expect(picture()).toContain('CLAUDE CODE');
  type('hello é');
  expect(picture()).toBe('HELLO, in coral bricks');
  type('');
  expect(picture()).toContain('CLAUDE CODE');
});

it('lets the crab out onto the desktop and back', () => {
  pass(500);
  act(() => button('Let Claude out')!.click());
  expect(button('Bring Claude home')).toBeNull();
  pass(1000);
  const crab = button('Bring Claude home')!;
  expect(container.contains(crab)).toBe(false);
  act(() => crab.click());
  expect(button('Bring Claude home')).toBeNull();
  expect(button('Let Claude out')).not.toBeNull();
});

it('calls the crab home when something is typed, and takes it along when it closes', () => {
  pass(100);
  act(() => button('Let Claude out')!.click());
  pass(1000);
  type('back');
  expect(button('Bring Claude home')).toBeNull();
  act(() => button('Let Claude out')!.click());
  pass(1000);
  expect(button('Bring Claude home')).not.toBeNull();
  act(() => root.render(<WindowProvider><p /></WindowProvider>));
  expect(button('Bring Claude home')).toBeNull();
});
