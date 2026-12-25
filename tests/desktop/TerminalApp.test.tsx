import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { FakeSerialDevice } from '../emulator/serial/FakeSerialDevice';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** Records what would be drawn. The real xterm.js is exercised in the browser check. */
class FakeTerminal {
  public static last: FakeTerminal;
  public readonly rows = 30;
  public readonly cols = 100;
  public drawn = '';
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

  it('says that Linux is not running and offers to start it', () => {
    const start = vi.spyOn(manager, 'bootWithSnapshotFastResume').mockResolvedValue();
    render();
    expect(container.querySelector('[role="status"]')?.textContent).toContain('Linux is not running');
    act(() => container.querySelector('button')?.click());
    expect(start).toHaveBeenCalledTimes(1);
  });

  it('shows the real reason when Linux could not start', async () => {
    render();
    act(() => manager.reportError('The Linux image is missing'));
    expect(container.textContent).toContain('The Linux image is missing');
    await act(() => manager.destroy());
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
