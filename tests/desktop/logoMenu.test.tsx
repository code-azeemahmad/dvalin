import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WindowProvider, useWindowManager } from '@/features/desktop/WindowContext';
import { TopMenuBar } from '@/components/retro/TopMenuBar';
import { OffScreen } from '@/components/retro/OffScreen';
import { EraseMemoryApp } from '@/components/applications/EraseMemoryApp';
import { ShutDownApp } from '@/components/applications/ShutDownApp';
import { SystemInfoApp } from '@/components/applications/SystemInfoApp';
import { LicensesApp } from '@/components/applications/LicensesApp';
import { EmulatorManager } from '@/features/emulator/EmulatorManager';
import * as memory from '@/features/settings/eraseMemory';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let manager: ReturnType<typeof useWindowManager>;

const Watch = () => {
  manager = useWindowManager();
  return null;
};
const show = (screen: React.ReactNode): void => act(() => root.render(<WindowProvider><Watch />{screen}</WindowProvider>));
const find = (label: string) =>
  Array.from(container.querySelectorAll('button')).find((el) => (el.getAttribute('aria-label') ?? el.textContent) === label);
const press = (label: string): Promise<void> => act(async () => find(label)!.click());
const getOpenApps = (): string[] => manager.windows.filter(({ isOpen }) => isOpen).map(({ appId }) => appId);

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.restoreAllMocks();
});

describe('logo menu', () => {
  it('lists its items in order and marks the logo while it is open', async () => {
    show(<TopMenuBar />);
    await press('Dvalin Menu');
    expect(Array.from(container.querySelectorAll('[role="menuitem"]')).map((el) => el.textContent)).toEqual([
      'About This OS', 'System Info', 'Settings', 'Licenses', 'Erase Memory…', 'Shut Down',
    ]);
    expect(find('Dvalin Menu')!.getAttribute('aria-expanded')).toBe('true');
    act(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); });
    expect(container.querySelector('[role="menu"]')).toBeNull();
  });

  it.each([
    ['About This OS', 'about'],
    ['System Info', 'system-info'],
    ['Settings', 'control-panel'],
    ['Licenses', 'licenses'],
    ['Erase Memory…', 'erase-memory'],
    ['Shut Down', 'shut-down'],
  ])('%s opens its window and closes the menu', async (label, appId) => {
    show(<TopMenuBar />);
    await press('Dvalin Menu');
    await press(label);
    expect(getOpenApps()).toEqual([appId]);
    expect(container.querySelector('[role="menu"]')).toBeNull();
  });
});

describe('System Info and Licenses', () => {
  it('shows the real memory size and state', () => {
    const system = EmulatorManager.getInstance();
    vi.spyOn(system, 'getStatus').mockReturnValue('running');
    vi.spyOn(system, 'onStateChange').mockReturnValue(() => undefined);
    show(<SystemInfoApp />);
    expect(container.textContent).toContain('128 MB');
    expect(container.textContent).toContain('Running');
  });

  it('links to every included license', () => {
    show(<LicensesApp />);
    expect(container.querySelector('a')!.getAttribute('href')).toContain('THIRD_PARTY_LICENSES.txt');
  });
});

describe('Erase Memory', () => {
  it('erases only after the button is pressed, then restarts', async () => {
    const erase = vi.spyOn(memory, 'eraseMemory').mockResolvedValue();
    const onErased = vi.fn();
    show(<EraseMemoryApp onErased={onErased} />);
    expect(erase).not.toHaveBeenCalled();
    await press('Erase Memory');
    expect(erase).toHaveBeenCalledOnce();
    expect(onErased).toHaveBeenCalledOnce();
  });

  it('says so and does not restart when erasing fails', async () => {
    vi.spyOn(memory, 'eraseMemory').mockRejectedValue(new Error('blocked'));
    const onErased = vi.fn();
    show(<EraseMemoryApp onErased={onErased} />);
    await press('Erase Memory');
    expect(onErased).not.toHaveBeenCalled();
    expect(container.querySelector('[role="alert"]')!.textContent).toContain('could not be erased');
    expect(find('Erase Memory')!.disabled).toBe(false);
  });

  it('Cancel closes the window and keeps everything', async () => {
    const erase = vi.spyOn(memory, 'eraseMemory').mockResolvedValue();
    show(<EraseMemoryApp />);
    act(() => { manager.openWindow('erase-memory'); });
    await press('Cancel');
    expect(getOpenApps()).toEqual([]);
    expect(erase).not.toHaveBeenCalled();
  });
});

describe('Shut Down', () => {
  it('asks first, and Cancel closes the window', async () => {
    const onShutDown = vi.fn();
    show(<ShutDownApp onShutDown={onShutDown} />);
    act(() => { manager.openWindow('shut-down'); });
    await press('Cancel');
    expect(getOpenApps()).toEqual([]);
    expect(onShutDown).not.toHaveBeenCalled();
    await press('Shut Down');
    expect(onShutDown).toHaveBeenCalledOnce();
  });

  it('waits while a session is being saved', async () => {
    vi.spyOn(EmulatorManager.getInstance(), 'getIsOperationLocked').mockReturnValue(true);
    const onShutDown = vi.fn();
    show(<ShutDownApp onShutDown={onShutDown} />);
    await press('Shut Down');
    expect(onShutDown).not.toHaveBeenCalled();
    expect(container.querySelector('[role="alert"]')!.textContent).toContain('busy');
  });

  it('can be turned on again only once it is off', async () => {
    const onTurnOn = vi.fn();
    show(<OffScreen isOff={false} onTurnOn={onTurnOn} />);
    expect(container.textContent).toContain('Shutting down');
    expect(find('Turn on')).toBeUndefined();
    show(<OffScreen isOff onTurnOn={onTurnOn} />);
    await press('Turn on');
    expect(onTurnOn).toHaveBeenCalledOnce();
  });
});
