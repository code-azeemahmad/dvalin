import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WindowProvider, useWindowManager } from '@/features/desktop/WindowContext';
import { DesktopWindow } from '@/components/desktop/DesktopWindow';
import { RetroDock } from '@/components/retro/RetroDock';
import { APP_REGISTRY } from '@/features/desktop/appRegistry';
import { getLaunchPoint } from '@/features/desktop/launchPoint';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let manager: ReturnType<typeof useWindowManager>;

function Desktop() {
  manager = useWindowManager();
  return (
    <>
      {manager.windows.filter(({ isOpen }) => isOpen).map((win) => (
        <DesktopWindow key={win.id} windowState={win}>content</DesktopWindow>
      ))}
      <RetroDock />
    </>
  );
}

const press = (label: string): void => act(() => container.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!.click());
const getWindow = (): HTMLElement => container.querySelector<HTMLElement>('[id^="window-"]')!;
const getState = () => manager.windows.find(({ appId }) => appId === 'terminal')!;

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  vi.stubGlobal('innerWidth', 1200);
  vi.stubGlobal('innerHeight', 900);
  act(() => root.render(<WindowProvider><Desktop /></WindowProvider>));
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
  delete (HTMLElement.prototype as Partial<HTMLElement>).animate;
});

describe('windows', () => {
  it('opens in the middle of the free space', () => {
    press('Terminal');
    const { position, size } = getState();
    expect(position.x + size.width / 2).toBeCloseTo(600, 0);
  });

  it('covers the whole screen when maximized and returns to its place', () => {
    press('Terminal');
    const before = getState();
    press('Maximize');
    expect(getWindow().style.position).toBe('fixed');
    expect(getWindow().style.width).toBe('100%');
    expect(getWindow().style.height).toBe('100%');
    press('Restore');
    expect(getWindow().style.position).toBe('absolute');
    expect(getState()).toMatchObject({ position: before.position, size: before.size });
  });

  it('hides the dock while a window covers the screen, and shows it at the bottom edge', () => {
    press('Terminal');
    const dock = container.querySelector('nav')!;
    expect(dock.dataset.hidden).toBeUndefined();
    press('Maximize');
    expect(dock.dataset.hidden).toBe('true');
    act(() => {
      container.querySelector('[data-testid="dock-edge"]')!.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    });
    expect(dock.dataset.hidden).toBeUndefined();
    act(() => {
      dock.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body }));
    });
    expect(dock.dataset.hidden).toBe('true');
  });

  it('hides the dock again when the pointer leaves the edge without reaching it', () => {
    press('Terminal');
    press('Maximize');
    const dock = container.querySelector<HTMLElement>('nav')!;
    const edge = container.querySelector('[data-testid="dock-edge"]')!;
    const move = (type: string, target: EventTarget | null): void =>
      act(() => { edge.dispatchEvent(new MouseEvent(type, { bubbles: true, relatedTarget: target })); });
    move('mouseover', null);
    move('mouseout', dock);
    expect(dock.dataset.hidden).toBeUndefined();
    move('mouseover', dock);
    move('mouseout', getWindow());
    expect(dock.dataset.hidden).toBe('true');
  });

  it('minimizes the active window from the dock and brings it back', () => {
    press('Terminal');
    press('Terminal');
    expect(getState().isMinimized).toBe(true);
    press('Terminal');
    expect(getState()).toMatchObject({ isMinimized: false, isFocused: true });
  });

  it('lists running apps that have no place in the dock', () => {
    act(() => {
      manager.openWindow('calculator');
    });
    press('Calculator');
    const calculator = manager.windows.find(({ appId }) => appId === 'calculator')!;
    expect(calculator.isMinimized).toBe(true);
    act(() => manager.closeWindow(calculator.id));
    expect(container.querySelector('button[aria-label="Calculator"]')).toBeNull();
  });

  it('closes after its animation, and at once when the user prefers less motion', () => {
    const animations: { onfinish?: () => void; cancel: () => void }[] = [];
    HTMLElement.prototype.animate = vi.fn(() => {
      const animation = { cancel: vi.fn() };
      animations.push(animation);
      return animation as unknown as Animation;
    });
    press('Terminal');
    press('Close');
    expect(getState().isOpen).toBe(true);
    act(() => animations.at(-1)?.onfinish?.());
    expect(getState().isOpen).toBe(false);

    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    press('Terminal');
    press('Close');
    expect(getState().isOpen).toBe(false);
  });

  it.each(Object.values(APP_REGISTRY).filter(({ isHidden }) => isHidden).map(({ id }) => id))('does not open the hidden app %s', (id) => {
    let opened = '';
    act(() => {
      opened = manager.openWindow(id);
    });
    expect(opened).toBe('');
    expect(manager.windows.some(({ isOpen }) => isOpen)).toBe(false);
  });
});

describe('launch point', () => {
  it('is where the user clicked, or the middle of the button used with the keyboard', () => {
    const button = container.querySelector<HTMLButtonElement>('button[aria-label="Trash"]')!;
    vi.spyOn(button, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 200, 40, 20));
    act(() => { button.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1, clientX: 33, clientY: 44 })); });
    expect(getLaunchPoint()).toEqual({ x: 33, y: 44 });
    act(() => button.click());
    expect(getLaunchPoint()).toEqual({ x: 120, y: 210 });
  });
});
