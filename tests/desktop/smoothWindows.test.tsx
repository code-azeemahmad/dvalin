import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { WindowProvider, useWindowManager } from '@/features/desktop/WindowContext';
import { DesktopWindow } from '@/components/desktop/DesktopWindow';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let manager: ReturnType<typeof useWindowManager>;
const countRender = vi.fn();

function Desktop() {
  manager = useWindowManager();
  countRender();
  return <>{manager.windows.filter(({ isOpen }) => isOpen).map((win) => <DesktopWindow key={win.id} windowState={win}>content</DesktopWindow>)}</>;
}

const frame = (): HTMLElement => container.querySelector<HTMLElement>('[id^="window-"]')!;
const state = () => manager.windows.find(({ appId }) => appId === 'calculator')!;
const mouse = (type: string, clientX: number, clientY: number, target: EventTarget = document): void =>
  act(() => { target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX, clientY })); });
const nextPicture = (): void => act(() => { vi.advanceTimersByTime(17); });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
  vi.stubGlobal('innerWidth', 1200);
  vi.stubGlobal('innerHeight', 900);
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
  act(() => root.render(<WindowProvider><Desktop /></WindowProvider>));
  act(() => { manager.openWindow('calculator'); });
  countRender.mockClear();
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('drags a window without rendering the desktop until it is let go', () => {
  const { position } = state();
  mouse('mousedown', 300, 300, frame().querySelector('.cursor-move')!);
  countRender.mockClear();
  for (let x = 301; x <= 340; x += 1) mouse('mousemove', x, 310);
  nextPicture();
  expect(frame().style.transform).toBe('translate(40px, 10px)');
  expect(countRender).not.toHaveBeenCalled();
  mouse('mouseup', 340, 310);
  expect(state().position).toEqual({ x: position.x + 40, y: position.y + 10 });
  expect(frame().style.transform).toBe('');
  expect(frame().style.left).toBe(`${position.x + 40}px`);
});

it('keeps a dragged window on the desktop, also while it moves', () => {
  const { position } = state();
  mouse('mousedown', 300, 300, frame().querySelector('.cursor-move')!);
  mouse('mousemove', 300, -5000);
  nextPicture();
  expect(frame().style.transform).toBe(`translate(0px, ${-position.y}px)`);
  mouse('mouseup', 300, -5000);
  expect(state().position.y).toBe(0);
});

it('resizes a window without rendering the desktop until it is let go', () => {
  const { size } = state();
  mouse('mousedown', 500, 500, frame().querySelector('[title="Resize window"]')!);
  countRender.mockClear();
  mouse('mousemove', 530, 520);
  nextPicture();
  expect(frame().style.width).toBe(`${size.width + 30}px`);
  expect(countRender).not.toHaveBeenCalled();
  mouse('mousemove', -900, -900);
  mouse('mouseup', -900, -900);
  expect(state().size).toEqual(state().minSize);
  expect(frame().style.width).toBe(`${state().minSize.width}px`);
});

it('stops following the pointer when the window is gone', () => {
  mouse('mousedown', 300, 300, frame().querySelector('.cursor-move')!);
  mouse('mousemove', 340, 310);
  act(() => manager.closeWindow(state().id));
  expect(() => { nextPicture(); mouse('mousemove', 350, 320); mouse('mouseup', 350, 320); }).not.toThrow();
  expect(vi.getTimerCount()).toBe(0);
});
