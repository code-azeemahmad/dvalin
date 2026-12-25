import React, { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fitToArea, getDesktopArea } from '@/features/desktop/desktopArea';
import { WindowProvider, useWindowManager } from '@/features/desktop/WindowContext';
import { DesktopWindow } from '@/components/desktop/DesktopWindow';
import { useSettings } from '@/features/settings/useSettings';
import { RetroDesktopIcons } from '@/components/retro/RetroDesktopIcons';
import { TextEditorApp } from '@/components/applications/TextEditorApp';
import { FileExplorerApp } from '@/components/applications/FileExplorerApp';

type Manager = ReturnType<typeof useWindowManager>;

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let manager: Manager;
let settings: ReturnType<typeof useSettings>;

function Probe() {
  manager = useWindowManager();
  settings = useSettings();
  return null;
}

const render = (children?: React.ReactNode) =>
  act(() => root.render(<WindowProvider><Probe />{children}</WindowProvider>));
const findWindow = (id: string) => manager.windows.find((win) => win.id === id)!;

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  vi.stubGlobal('innerWidth', 1200);
  vi.stubGlobal('innerHeight', 900);
});

afterEach(() => {
  act(() => settings?.resetSettings());
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

describe('desktop area', () => {
  it('measures the space between the menu bar and the dock in scaled units', () => {
    expect(getDesktopArea(1)).toEqual({ width: 1200, height: 776 });
    expect(getDesktopArea(1.5)).toEqual({ width: 800, height: 476 });
  });

  it('keeps a window that fits and shrinks one that does not', () => {
    const area = { width: 1000, height: 700 };
    const small = { position: { x: 50, y: 60 }, size: { width: 400, height: 300 } };
    expect(fitToArea(small.position, small.size, area)).toEqual(small);
    expect(fitToArea({ x: 80, y: 40 }, { width: 1060, height: 830 }, area)).toEqual({
      position: { x: 0, y: 0 },
      size: { width: 1000, height: 700 },
    });
  });

  it.each([1, 1.5])('opens and maximizes the Linux desktop inside the screen at scale %s', (scale) => {
    render();
    act(() => settings.setDisplayScale(scale));
    const area = getDesktopArea(scale);
    let id = '';
    act(() => { id = manager.openWindow('linux-desktop'); });

    const opened = findWindow(id);
    expect(opened.position.x + opened.size.width).toBeLessThanOrEqual(area.width);
    expect(opened.position.y + opened.size.height).toBeLessThanOrEqual(area.height);

    act(() => manager.maximizeWindow(id));
    expect(findWindow(id).size).toEqual(area);
  });

  it('moves a dragged window as far as the pointer at every scale', () => {
    const Window = () => {
      const win = useWindowManager().windows.find((w) => w.appId === 'calculator');
      return win ? <DesktopWindow windowState={win}>content</DesktopWindow> : null;
    };
    render(<Window />);
    act(() => settings.setDisplayScale(1.5));
    let id = '';
    act(() => { id = manager.openWindow('calculator'); });
    const before = findWindow(id).position;

    const title = Array.from(container.querySelectorAll('span, div')).filter((el) => el.textContent?.includes('Calculator')).at(-1)!;
    const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true, clientX: 300, clientY: 300 });
    act(() => { title.dispatchEvent(press); });
    expect(press.defaultPrevented).toBe(true); // the content keeps keyboard focus
    act(() => { document.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: 360, clientY: 330 })); });
    act(() => { document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); });

    expect(findWindow(id).position).toEqual({ x: before.x + 40, y: before.y + 20 });
  });
});

describe('desktop shortcuts', () => {
  const Editor = () => {
    const win = useWindowManager().windows.find((w) => w.appId === 'text-editor');
    return win ? <div data-testid="editor"><TextEditorApp document={win.document} /></div> : null;
  };
  const clickIcon = (label: string) => {
    const icon = Array.from(container.querySelectorAll('span')).find((el) => el.textContent?.trim() === label)!;
    act(() => { icon.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
  };
  const editorText = () => container.querySelector<HTMLTextAreaElement>('[data-testid="editor"] textarea')!.value;

  it('opens the document that was clicked, also when the editor is already open', () => {
    render(<><RetroDesktopIcons /><Editor /></>);
    clickIcon('ReadMe.txt');
    expect(editorText()).toContain('WELCOME TO DVALIN OS');
    clickIcon("Durin's Journal");
    expect(editorText()).not.toContain('WELCOME TO DVALIN OS');
    clickIcon('ReadMe.txt');
    expect(editorText()).toContain('WELCOME TO DVALIN OS');
  });

  it('leaves opening a social link to the browser, so it opens once', () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    render(<RetroDesktopIcons />);
    clickIcon('My Socials');
    const link = container.querySelector<HTMLAnchorElement>('[data-testid="my-socials-modal"] a')!;
    link.addEventListener('click', (event) => event.preventDefault());
    act(() => link.click());
    expect(open).not.toHaveBeenCalled();
    expect(link.target).toBe('_blank');
    open.mockRestore();
  });

  it('shows thumbnails for webp wallpapers', () => {
    render(<FileExplorerApp />);
    const folder = Array.from(container.querySelectorAll('button, div, span')).filter((el) => el.textContent?.trim() === 'Wallpapers').at(-1)!;
    act(() => { folder.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
    act(() => { folder.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); });
    expect(container.querySelector('img[alt="winter-mountain.webp"]')).not.toBeNull();
  });
});
