import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { FakeSerialDevice } from './serial/FakeSerialDevice';

const vms: FakeV86[] = [];
let startMode: 'start' | 'fail' = 'start';

class FakeV86 extends FakeSerialDevice {
  public readonly restart = vi.fn();
  public readonly destroy = vi.fn().mockResolvedValue(undefined);
  public readonly keyboard_set_status = vi.fn();
  public readonly restore_state = vi.fn().mockResolvedValue(undefined);
  public readonly save_state = vi.fn().mockResolvedValue(new Uint8Array([1, 2, 3]).buffer);
  private readonly handlers = new Map<string, ((value: never) => void)[]>();

  constructor(public readonly options: { initial_state?: unknown }) {
    super();
    vms.push(this);
    queueMicrotask(() => {
      if (startMode === 'fail') {
        this.fire('download-error', { file_name: 'v86.wasm' });
        return;
      }
      this.fire('emulator-ready');
      this.fire('emulator-started');
    });
    // The agent shell restarts when interrupted.
    this.onSend = (port, text) => {
      if (port === 1 && text === '\x03') this.emit(1, '___WEBOS_AGENT_READY___\r\n');
    };
  }

  public override add_listener(event: string, listener: (value: never) => void): void {
    super.add_listener(event, listener as (byte: number) => void);
    this.handlers.set(event, [...(this.handlers.get(event) ?? []), listener]);
  }

  public fire(event: string, value?: unknown): void {
    this.handlers.get(event)?.forEach((handler) => handler(value as never));
  }
}

vi.mock('v86', () => ({ V86: FakeV86 }));
vi.mock('@/features/emulator/boot/createV86Options', () => ({
  createV86Options: vi.fn(async ({ initialState }: { initialState?: ArrayBuffer }) => ({ initial_state: initialState })),
}));

const { EmulatorManager } = await import('@/features/emulator/EmulatorManager');
const { createV86Options } = await import('@/features/emulator/boot/createV86Options');
const { SnapshotStorage, computeHardwareConfigHash } = await import('@/services/persistence');
const manager = EmulatorManager.getInstance();

async function bootToShell(): Promise<FakeV86> {
  await manager.boot();
  await vi.waitFor(() => expect(manager.getStatus()).toBe('running'));
  const vm = vms.at(-1)!;
  vm.emit(0, 'durin@dvalin:~$ ');
  vm.emit(1, '___WEBOS_AGENT_READY___\r\n');
  await vi.waitFor(() => expect(manager.getAgentPort().getIsReady()).toBe(true));
  return vm;
}

const saveSnapshot = (hash = computeHardwareConfigHash(manager.getConfig())) =>
  SnapshotStorage.getInstance().saveSnapshot({
    name: 'saved',
    data: new Uint8Array([9]).buffer,
    hardwareConfigHash: hash,
    displayResolution: { width: 640, height: 400, bpp: 8 },
  });

describe('EmulatorManager with a running VM', () => {
  beforeEach(async () => {
    startMode = 'start';
    await manager.destroy();
    vms.length = 0;
    for (const { id } of await SnapshotStorage.getInstance().listSnapshots()) {
      await SnapshotStorage.getInstance().deleteSnapshot(id);
    }
  });

  it('is ready only once the genuine prompt has arrived on ttyS0', async () => {
    await manager.boot();
    expect(manager.getIsShellReady()).toBe(false);
    await bootToShell();
    expect(manager.getIsShellReady()).toBe(true);
  });

  it('reboots the guest itself, instead of always resetting the hardware', async () => {
    const vm = await bootToShell();
    await expect(manager.safeRestart('guest-reboot')).resolves.toBe(true);

    expect(vm.sent.at(-1)).toEqual({ port: 1, text: 'sudo reboot\n' });
    expect(vm.restart).not.toHaveBeenCalled();
    expect(manager.getStatus()).toBe('booting');
    expect(manager.getIsShellReady()).toBe(false);

    vm.emit(0, 'durin@dvalin:~$ ');
    await vi.waitFor(() => expect(manager.getStatus()).toBe('running'));
  });

  it('resets the hardware when asked to, or when no shell can reboot', async () => {
    const vm = await bootToShell();
    await manager.safeRestart('emulator-reset');
    expect(vm.restart).toHaveBeenCalledTimes(1);
  });

  it('launches guest apps through the agent shell, never by typing', async () => {
    const vm = await bootToShell();
    expect(manager.launchRegisteredGuestApp('aterm')).toBe(true);
    expect(vm.sent.at(-1)).toEqual({ port: 1, text: '( DISPLAY=:0 aterm & ) </dev/null >/dev/null 2>&1\n' });
  });

  it('cancels a boot that is overtaken by destroy', async () => {
    const booting = manager.boot();
    await manager.destroy();
    await booting;
    expect(vms).toHaveLength(0);
    expect(manager.getStatus()).toBe('idle');
  });

  it('destroys the old VM before starting another', async () => {
    const first = await bootToShell();
    first.fire('emulator-stopped');
    expect(manager.getStatus()).toBe('stopped');
    await bootToShell();
    expect(first.destroy).toHaveBeenCalledTimes(1);
  });

  it('restores a snapshot into a running VM and wakes both shells without typing a command', async () => {
    const vm = await bootToShell();
    const { id } = await saveSnapshot();
    await expect(manager.restoreSnapshotById(id)).resolves.toBe(true);
    await vi.waitFor(() => expect(manager.getIsShellReady()).toBe(true));
    expect(vm.restore_state).toHaveBeenCalled();
    expect(vm.sent.filter(({ port }) => port === 0).map(({ text }) => text)).toEqual(['\x0c']);
  });

  it('starts from the newest compatible snapshot, skipping incompatible ones', async () => {
    await saveSnapshot();
    await new Promise((resolve) => setTimeout(resolve, 5));
    await saveSnapshot('made-by-an-older-version');
    await manager.bootWithSnapshotFastResume();
    expect(vms).toHaveLength(1);
    expect(vms[0].options.initial_state).toBeDefined();
    expect(manager.getStatus()).toBe('running');
  });

  it('reports a restore as failed when the VM does not start', async () => {
    const { id } = await saveSnapshot();
    startMode = 'fail';
    await expect(manager.restoreSnapshotById(id)).rejects.toThrow('v86.wasm');
    expect(manager.getStatus()).toBe('error');
    expect(manager.getIsOperationLocked()).toBe(false);
  });

  it('refuses a snapshot from another edition', async () => {
    const { id } = await saveSnapshot(computeHardwareConfigHash({ ...manager.getConfig(), cdromUrl: '/Core.iso' }));
    await expect(manager.restoreSnapshotById(id)).rejects.toThrow();
    expect(vms).toHaveLength(0);
  });

  it('passes keys to the guest screen only while captured', async () => {
    const vm = await bootToShell();
    expect(vm.keyboard_set_status).toHaveBeenLastCalledWith(false);
    manager.setKeyboardCapture(true);
    expect(vm.keyboard_set_status).toHaveBeenLastCalledWith(true);
    manager.setKeyboardCapture(false);
  });

  it('forgets the download when Linux is stopped midway', async () => {
    const progress = { fileName: 'a.iso', fileIndex: 0, fileCount: 1, loaded: 1, total: 4, percent: 25 };
    let report: (value: typeof progress | null) => void = () => {};
    let finish: () => void = () => {};
    vi.mocked(createV86Options).mockImplementationOnce(({ onProgress }) => {
      report = onProgress;
      return new Promise((resolve) => {
        finish = () => resolve({} as Awaited<ReturnType<typeof createV86Options>>);
      });
    });
    const boot = manager.boot();
    await vi.waitFor(() => expect(createV86Options).toHaveBeenCalled());
    await vi.waitFor(() => {
      report(progress);
      expect(manager.getDownloadProgress()).toEqual(progress);
    });

    await manager.destroy();
    expect(manager.getDownloadProgress()).toBeNull();
    report(progress);
    expect(manager.getDownloadProgress()).toBeNull();
    finish();
    await boot;
  });
});
