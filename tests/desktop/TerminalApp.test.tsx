import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { getTheme } from '@/features/desktop/themes';
import { useSettings } from '@/features/settings/useSettings';
import { FakeSerialDevice } from '../emulator/serial/FakeSerialDevice';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** Records what would be drawn. The real xterm.js is exercised in the browser check. */
class FakeTerminal {
  public static last: FakeTerminal;
  public readonly rows = 30;
  public readonly cols = 100;
  public drawn = '';
  public options: { theme?: { background?: string } } = {};
  public isDisposed = false;
  public type: (data: string) => void = () => {};
  constructor() {
    FakeTerminal.last = this;
  }
  public loadAddon(): void {}
  public open(): void {}
  public focus(): void {}
  public onResize(): void {}
  public onData(listener: (data: string) => void): void {
    this.type = listener;
  }
  public write(data: Uint8Array, done?: () => void): void {
    this.drawn += new TextDecoder().decode(data);
    done?.();
  }
  public dispose(): void {
    this.isDisposed = true;
  }
}

vi.mock('@xterm/xterm', () => ({ Terminal: FakeTerminal }));
vi.mock('@xterm/addon-fit', () => ({ FitAddon: class { public fit(): void {} } }));
vi.stubGlobal('ResizeObserver', class { public observe(): void {} public disconnect(): void {} });

const { TerminalApp } = await import('@/components/applications/TerminalApp');
const { EmulatorManager } = await import('@/features/emulator/EmulatorManager');
const manager = EmulatorManager.getInstance();

describe('TerminalApp', () => {
  let container: HTMLElement;
  let root: Root;
  let device: FakeSerialDevice;

  const emit = (port: number, text: string): Promise<void> =>
    act(async () => {
      device.emit(port, text);
      await Promise.resolve();
    });

  beforeEach(async () => {
    device = new FakeSerialDevice();
    manager.getTerminalPort().attach(device);
    manager.getAgentPort().attach(device);
    container = document.createElement('div');
    root = createRoot(container);
  });
  afterEach(() => {
    act(() => root.unmount());
    manager.getTerminalPort().detach();
    manager.getAgentPort().detach();
    vi.restoreAllMocks();
  });
  const render = (): void => act(() => root.render(<TerminalApp />));

  it('shows how much of the system has arrived, also when opened midway', () => {
    const progress = { fileName: 'TinyCore-17.1.iso', fileIndex: 0, fileCount: 1, loaded: 13 * 1024 * 1024, total: 26 * 1024 * 1024, percent: 50 };
    vi.spyOn(manager, 'onStateChange').mockImplementation((listener) => {
      listener('initializing');
      return () => {};
    });
    vi.spyOn(manager, 'getDownloadProgress').mockReturnValue(progress);
    let report: (value: typeof progress | null) => void = () => {};
    vi.spyOn(manager, 'onProgress').mockImplementation((listener) => {
      report = listener;
      return () => {};
    });
    render();
    const bar = (): Element | null => container.querySelector('[role="progressbar"]');
    expect(container.textContent).toContain('Getting the system ready: 13.0 of 26.0 MB (50%)');
    expect(bar()?.getAttribute('aria-valuenow')).toBe('50');

    act(() => report({ ...progress, total: 0, percent: 0 }));
    expect(container.textContent).toContain('Getting the system ready: 13.0 MB');

    act(() => report(null));
    expect(bar()).toBeNull();
    expect(container.textContent).toContain('The system is starting');
  });

  it('draws exactly what the guest sends, including output from before it was opened', async () => {
    await emit(0, 'earlier\r\n');
    render();
    await emit(0, 'tc@box:~$ ');
    expect(FakeTerminal.last.drawn).toBe('earlier\r\ntc@box:~$ ');
  });

  it('sends keys to the guest once, and prints nothing itself', async () => {
    render();
    await emit(0, 'tc@box:~$ ');
    const before = FakeTerminal.last.drawn;
    FakeTerminal.last.type('uname -a\r');
    FakeTerminal.last.type('\x03');
    expect(device.sent.filter(({ port }) => port === 0).map(({ text }) => text)).toEqual(['uname -a\r', '\x03']);
    expect(FakeTerminal.last.drawn).toBe(before);
  });

  it('ignores keys until the guest shell is ready', () => {
    render();
    FakeTerminal.last.type('ls\r');
    expect(device.sent).toEqual([]);
  });

  it('sets the terminal size over the other serial line', async () => {
    const run = vi.spyOn(manager, 'runGuestCommand').mockResolvedValue({ output: '', exitCode: 0 });
    render();
    await emit(1, '___WEBOS_AGENT_READY___\r\n');
    await vi.waitFor(() => expect(run).toHaveBeenCalled());
    expect(run.mock.calls[0][0]).toContain('stty -F /dev/ttyS0 rows 30 cols 100');
    expect(device.sent.filter(({ port }) => port === 0)).toEqual([]);
  });

  it('says that the system is off and offers to start it', () => {
    const start = vi.spyOn(manager, 'bootWithSnapshotFastResume').mockResolvedValue();
    render();
    expect(container.querySelector('[role="status"]')?.textContent).toContain('The system is off');
    act(() => container.querySelector('button')?.click());
    expect(start).toHaveBeenCalledTimes(1);
  });

  it('offers another start when the system could not start, and keeps the reason in the log', async () => {
    render();
    act(() => manager.reportError('The Linux image is missing'));
    expect(container.textContent).toContain('The system could not start');
    expect(container.textContent).not.toContain('Linux');
    expect(container.querySelector('button')?.textContent).toContain('Start');
    expect(manager.getLogs().some(({ message }) => message.includes('The Linux image is missing'))).toBe(true);
    await act(() => manager.destroy());
  });

  it('takes the colours of the theme, also when it changes', () => {
    let setTheme: ReturnType<typeof useSettings>['setTheme'] = () => {};
    const Probe = () => {
      ({ setTheme } = useSettings());
      return null;
    };
    act(() => root.render(<><Probe /><TerminalApp /></>));
    expect(FakeTerminal.last.options.theme?.background).toBe(getTheme('dragon-tide').palette.abyss);
    act(() => setTheme('ember-forge'));
    expect(FakeTerminal.last.options.theme?.background).toBe(getTheme('ember-forge').palette.abyss);
    act(() => setTheme('dragon-tide'));
  });

  it('disconnects when closed', async () => {
    render();
    const terminal = FakeTerminal.last;
    act(() => root.render(<div />));
    expect(terminal.isDisposed).toBe(true);
    await emit(0, 'later');
    expect(terminal.drawn).not.toContain('later');
  });
});
