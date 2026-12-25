import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CalculatorApp } from '@/components/applications/CalculatorApp';
import { MusicPlayerApp } from '@/components/applications/MusicPlayerApp';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.useFakeTimers();
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.useRealTimers();
});

/** A browser counts mouse clicks in `detail`; a click made with a key has 0. */
const click = (button: HTMLElement, detail: number): void =>
  act(() => {
    button.focus();
    button.dispatchEvent(new MouseEvent('click', { bubbles: true, detail }));
  });
/** Returns whether the app used the key itself. */
const pressKey = (key: string): boolean => {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  act(() => {
    document.activeElement!.dispatchEvent(event);
  });
  return event.defaultPrevented;
};
const find = (selector: string): HTMLElement => container.querySelector<HTMLElement>(selector)!;

it('plays with the space bar after a disc was chosen with the mouse', () => {
  act(() => root.render(<MusicPlayerApp />));
  click(find('button[title="RED"]'), 1);
  expect(pressKey(' ')).toBe(true);
  expect(find('button[aria-label="Pause"]')).not.toBeNull();
});

it('leaves the space bar to a disc that was reached with the keyboard', () => {
  act(() => root.render(<MusicPlayerApp />));
  click(find('button[title="RED"]'), 0);
  expect(pressKey(' ')).toBe(false);
  expect(find('button[aria-label="Pause"]')).toBeNull();
});

it('works out the sum with Enter after a key was clicked with the mouse', () => {
  act(() => root.render(<CalculatorApp />));
  const seven = [...container.querySelectorAll('button')].find((button) => button.textContent === '7')!;
  click(seven, 1);
  expect(document.activeElement).not.toBe(seven);
  expect(pressKey('Enter')).toBe(true);
});

it('leaves Enter to a calculator key that was reached with the keyboard', () => {
  act(() => root.render(<CalculatorApp />));
  const seven = [...container.querySelectorAll('button')].find((button) => button.textContent === '7')!;
  click(seven, 0);
  expect(pressKey('Enter')).toBe(false);
});
