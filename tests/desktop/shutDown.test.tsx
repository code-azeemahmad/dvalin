import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { DesktopShell } from '@/components/desktop/DesktopShell';
import { EmulatorManager } from '@/features/emulator/EmulatorManager';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
const system = EmulatorManager.getInstance();

const press = (label: string, inside = 'body'): Promise<void> =>
  act(async () => {
    const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>(`${inside} button`));
    buttons.find((el) => (el.getAttribute('aria-label') ?? el.textContent) === label)!.click();
  });
const pressEnter = (): Promise<void> => act(async () => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); });
const signIn = async (): Promise<void> => {
  await pressEnter();
  await act(async () => { container.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
};
const chooseShutDown = async (): Promise<void> => {
  await press('Dvalin Menu');
  await press('Shut Down', '[role="menu"]');
  await press('Shut Down', '[role="dialog"]');
};

beforeEach(async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null)));
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  vi.spyOn(system, 'bootWithSnapshotFastResume').mockResolvedValue();
  await act(async () => root.render(<DesktopShell />));
  await signIn();
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('shuts the system down, then starts again with no open windows', async () => {
  let finish: (value: boolean) => void = () => undefined;
  const shutDown = vi.spyOn(system, 'gracefulShutdown').mockReturnValue(new Promise((resolve) => { finish = resolve; }));
  await chooseShutDown();
  expect(shutDown.mock.calls).toEqual([[0]]); // not ready yet, so there is no wait
  expect(container.textContent).toContain('Shutting down');

  await act(async () => finish(true));
  expect(container.textContent).toContain('Dvalin OS is off');
  await press('Turn on');
  expect(system.bootWithSnapshotFastResume).toHaveBeenCalledTimes(2);
  await signIn();
  expect(container.querySelector('[role="dialog"]')).toBeNull();
});

it('gives a ready system time to shut down, and is off even when that fails', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  vi.spyOn(system, 'getIsShellReady').mockReturnValue(true);
  const shutDown = vi.spyOn(system, 'gracefulShutdown').mockRejectedValue(new Error('locked'));
  await chooseShutDown();
  expect(shutDown.mock.calls).toEqual([[undefined]]);
  expect(container.textContent).toContain('Dvalin OS is off');
});
