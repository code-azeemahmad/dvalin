import {
  EmulatorStatus,
  EmulatorConfig,
  EmulatorLogEntry,
  LogLevel,
  ScreenDimensions,
  StateChangeListener,
  LogListener,
  DownloadProgress,
  ProgressListener,
  ScreenSizeListener,
} from './types';
import { DEFAULT_EMULATOR_CONFIG } from './config';
import { createV86Options } from './boot/createV86Options';
import { GuestSerialPort } from './serial/GuestSerialPort';
import { GUEST_HOST, GUEST_USER } from './boot/initrdOverlay';
import { GuestCommandRunner, GuestCommandResult } from './serial/GuestCommandRunner';
import { getScreenElement } from './screenHost';
import {
  SnapshotStorage,
  computeHardwareConfigHash,
  validateHardwareCompatibility,
  HardwareMismatchError,
  OperationLockedError,
  SnapshotMetadata,
} from '@/services/persistence';

const BASELINE_DELAY_MS = 1500;
const DESKTOP_WAIT_SECONDS = 120;

function describeError(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

/**
 * Singleton service responsible for managing the v86 emulator instance lifecycle.
 * Ensures strict single-instance semantics, clean teardown, and typed event propagation.
 */
export class EmulatorManager {
  private static instance: EmulatorManager | null = null;

  private v86Instance: any = null;
  private status: EmulatorStatus = 'idle';
  private config: EmulatorConfig = DEFAULT_EMULATOR_CONFIG;
  private logs: EmulatorLogEntry[] = [];
  private lastError: string | null = null;
  private screenDimensions: ScreenDimensions = { width: 640, height: 400, bpp: 8 };
  private instructionCount: number = 0;
  /** Changes on every boot and destroy, so that a superseded boot can tell it must stop. */
  private bootGeneration: number = 0;
  private isKeyboardCaptured: boolean = false;
  private baselineTimer: ReturnType<typeof setTimeout> | null = null;

  // Genuine guest shells: ttyS0 for the Terminal app, ttyS1 for OS Lab and the resource monitor
  private readonly terminalPort = new GuestSerialPort(0, `${GUEST_USER}@${GUEST_HOST}:`);
  private readonly agentPort = new GuestSerialPort(1, '___WEBOS_AGENT_READY___', true);
  private readonly commandRunner = new GuestCommandRunner(this.agentPort);

  // Operation concurrency locking
  private isOperationLocked: boolean = false;
  private activeOperation: string | null = null;

  // Listeners
  private stateListeners = new Set<StateChangeListener>();
  private logListeners = new Set<LogListener>();
  private downloadProgress: DownloadProgress | null = null;
  private progressListeners = new Set<ProgressListener>();
  private screenSizeListeners = new Set<ScreenSizeListener>();

  private constructor() {
    this.terminalPort.onReadyChange((ready) => {
      if (ready) this.handleShellReady();
    });
  }

  public static getInstance(): EmulatorManager {
    if (!EmulatorManager.instance) {
      EmulatorManager.instance = new EmulatorManager();
    }
    return EmulatorManager.instance;
  }

  public getStatus(): EmulatorStatus {
    return this.status;
  }

  public getLastError(): string | null {
    return this.lastError;
  }

  public getLogs(): EmulatorLogEntry[] {
    return [...this.logs];
  }

  public getConfig(): Readonly<EmulatorConfig> {
    return this.config;
  }

  /** The user's interactive guest shell. */
  public getTerminalPort(): GuestSerialPort {
    return this.terminalPort;
  }

  /** The non-interactive guest shell behind runGuestCommand. */
  public getAgentPort(): GuestSerialPort {
    return this.agentPort;
  }

  /** Runs a command in the guest's agent shell and returns its real output and exit code. */
  public runGuestCommand(command: string, timeoutMs?: number): Promise<GuestCommandResult> {
    return this.commandRunner.run(command, timeoutMs);
  }

  public getScreenDimensions(): ScreenDimensions {
    return this.screenDimensions;
  }

  public getIsShellReady(): boolean {
    return this.terminalPort.getIsReady();
  }

  public getIsOperationLocked(): boolean {
    return this.isOperationLocked;
  }

  public getActiveOperation(): string | null {
    return this.activeOperation;
  }

  public getInstructionCount(): number {
    if (this.v86Instance && typeof this.v86Instance.get_instruction_counter === 'function') {
      try {
        this.instructionCount = this.v86Instance.get_instruction_counter();
      } catch {
        // Ignore if disposed
      }
    }
    return this.instructionCount;
  }

  public configure(configPartial: Partial<EmulatorConfig>): void {
    if (this.status !== 'idle' && this.status !== 'stopped' && this.status !== 'error') {
      throw new Error(`Cannot configure emulator while in state: ${this.status}`);
    }
    this.config = { ...this.config, ...configPartial };
    this.addLog('info', `Emulator configured: ${JSON.stringify(configPartial)}`);
  }

  /**
   * Fast resume from the latest saved snapshot in IndexedDB.
   * If available, restores the VM memory state bypassing the entire boot sequence in <50ms.
   * If no valid snapshot exists, falls back cleanly to cold boot.
   */
  public async bootWithSnapshotFastResume(): Promise<void> {
    if (this.status === 'initializing' || this.status === 'booting' || this.status === 'running') {
      return;
    }
    try {
      const snapshot = await this.findCompatibleSnapshot();
      if (snapshot) {
        this.addLog('info', `Resuming from snapshot "${snapshot.name}"...`);
        await this.restoreSnapshotById(snapshot.id);
        return;
      }
    } catch (err: unknown) {
      this.addLog('warn', `Snapshot resume failed (${describeError(err)}); booting Linux normally.`);
      await this.destroy();
    }
    return this.boot();
  }

  private async findCompatibleSnapshot(): Promise<SnapshotMetadata | undefined> {
    const snapshots = await SnapshotStorage.getInstance().listSnapshots();
    const currentHash = computeHardwareConfigHash(this.config);
    return snapshots.find((snapshot) => validateHardwareCompatibility(snapshot.hardwareConfigHash, currentHash));
  }

  /**
   * Initializes and starts the v86 virtual machine.
   * Optionally accepts an initial state to instantly restore from a saved memory snapshot.
   */
  public async boot(initialState?: ArrayBuffer): Promise<void> {
    if (this.status === 'initializing' || this.status === 'booting' || this.status === 'running') {
      this.addLog('warn', `Boot requested while emulator is already in state: ${this.status}`);
      return;
    }

    const generation = ++this.bootGeneration;
    this.setStatus('initializing');
    this.lastError = null;
    this.addLog(
      'info',
      initialState
        ? 'Restoring WebOS virtual machine directly from memory snapshot...'
        : 'Starting WebOS virtual machine initialization...'
    );

    try {
      // A stopped VM may still exist; there must only ever be one.
      await this.releaseInstance();
      const { V86 } = await import('v86');
      const options = await createV86Options({
        config: this.config,
        screenContainer: getScreenElement(),
        initialState,
        onProgress: (progress) => {
          if (generation === this.bootGeneration) this.setDownloadProgress(progress);
        },
        onLog: (level, message) => this.addLog(level, message),
      });
      if (generation !== this.bootGeneration) {
        this.addLog('info', 'Boot cancelled.');
        return;
      }

      this.addLog('info', `Initializing virtual hardware: RAM=${this.config.memorySize / 1024 / 1024}MB, CDROM=${this.config.cdromUrl}`);
      // v86's own types leave out keyboard_set_status and type every event listener separately.
      const emulator: any = new V86(options);
      this.v86Instance = emulator;
      emulator.keyboard_set_status(this.isKeyboardCaptured);
      this.registerLifecycleListeners(emulator);
      this.registerScreenListeners(emulator);
      this.terminalPort.attach(emulator);
      this.agentPort.attach(emulator);
      if (initialState) await this.wakeShellsAfterRestore(emulator);
    } catch (err: unknown) {
      if (generation !== this.bootGeneration) return;
      const message = describeError(err);
      this.addLog('error', `Initialization failed: ${message}`);
      this.lastError = message;
      this.setStatus('error');
    }
  }

  private registerLifecycleListeners(emulator: any): void {
    const isCurrent = (): boolean => this.v86Instance === emulator;

    emulator.add_listener('download-error', (e: any) => {
      if (isCurrent()) this.reportError(`Failed to load asset: ${e.file_name || 'unknown'}`);
    });

    emulator.add_listener('emulator-ready', () => {
      if (!isCurrent()) return;
      this.addLog('info', 'SeaBIOS and hardware initialized. Booting Linux kernel...');
      if (this.status === 'initializing') this.setStatus('booting');
    });

    emulator.add_listener('emulator-started', () => {
      if (!isCurrent()) return;
      this.addLog('info', 'Emulator core started execution.');
      if (this.status === 'booting' || this.status === 'initializing') this.setStatus('running');
    });

    emulator.add_listener('emulator-stopped', () => {
      if (!isCurrent()) return;
      this.addLog('info', 'Emulator stopped.');
      // save_state and restore_state pause the VM briefly; that is not a stop.
      if (this.status !== 'capturing' && this.status !== 'restoring') this.setStatus('stopped');
    });
  }

  private registerScreenListeners(emulator: any): void {
    emulator.add_listener('screen-set-size', ([width, height, bpp]: [number, number, number]) => {
      if (this.v86Instance !== emulator) return;
      this.screenDimensions = { width, height, bpp };
      this.addLog('info', `Display resolution changed: ${width}x${height} @ ${bpp}bpp`);
      this.screenSizeListeners.forEach((fn) => fn(this.screenDimensions));
    });
  }

  private handleShellReady(): void {
    this.addLog('info', 'Genuine Linux shell ready on ttyS0.');
    if (this.status === 'booting') this.setStatus('running');
    if (this.baselineTimer) clearTimeout(this.baselineTimer);
    this.baselineTimer = setTimeout(() => {
      this.saveBaselineSnapshot().catch((err: unknown) => {
        this.addLog('warn', `Fast-boot snapshot was not saved: ${describeError(err)}`);
      });
    }, BASELINE_DELAY_MS);
  }

  /** Saves one snapshot of a freshly booted guest, so that the next visit can skip the boot. */
  private async saveBaselineSnapshot(): Promise<void> {
    if (typeof indexedDB === 'undefined' || (await this.findCompatibleSnapshot())) return;
    // In the graphical edition, wait for the desktop as well.
    const wait = `[ -e /etc/sysconfig/Xserver ] || exit 0; for i in $(seq ${DESKTOP_WAIT_SECONDS}); do pidof flwm >/dev/null && sleep 3 && exit 0; sleep 1; done; exit 1`;
    const { exitCode } = await this.runGuestCommand(wait, (DESKTOP_WAIT_SECONDS + 30) * 1000);
    if (exitCode !== 0) throw new Error('the guest desktop did not start');
    if (this.status !== 'running') return;
    await this.captureAndSaveSnapshot(
      'Fast Boot Baseline',
      'Automatic snapshot taken after the first boot, for a faster start next time',
      ['fast-boot', 'auto']
    );
  }

  /**
   * A restored guest does not announce its shells again. Start a clean agent shell; once it answers,
   * the guest is alive and the terminal is usable too. Ctrl+L only redraws, so it is safe in any program.
   */
  private async wakeShellsAfterRestore(emulator: any): Promise<void> {
    await this.waitUntilStarted();
    if (this.v86Instance !== emulator || this.status === 'error') return;
    this.expectGuestReboot();
    const stop = this.agentPort.onReadyChange((ready) => {
      if (!ready) return;
      stop();
      if (this.v86Instance === emulator) this.terminalPort.markReady();
    });
    this.terminalPort.send('\x0c');
    this.agentPort.send('\x03');
  }

  private waitUntilStarted(): Promise<void> {
    return new Promise((resolve) => {
      const isStarting = (status: EmulatorStatus): boolean => status === 'initializing' || status === 'booting';
      if (!isStarting(this.status)) {
        resolve();
        return;
      }
      const stop = this.onStateChange((status) => {
        if (isStarting(status)) return;
        stop();
        resolve();
      });
    });
  }

  private async releaseInstance(): Promise<void> {
    if (this.baselineTimer) clearTimeout(this.baselineTimer);
    this.baselineTimer = null;
    this.terminalPort.detach();
    this.agentPort.detach();
    const instance = this.v86Instance;
    this.v86Instance = null;
    if (!instance) return;
    try {
      await instance.destroy();
    } catch (err: unknown) {
      this.addLog('warn', `Warning during emulator destroy: ${describeError(err)}`);
    }
  }

  public async stop(): Promise<void> {
    if (!this.v86Instance) return;
    this.setStatus('stopping');
    this.addLog('info', 'Stopping emulator...');
    try {
      await this.v86Instance.stop();
      this.setStatus('stopped');
    } catch (err: any) {
      this.addLog('error', `Error stopping emulator: ${err?.message}`);
      this.setStatus('error');
    }
  }

  public async restart(): Promise<void> {
    if (!this.v86Instance) return;
    this.addLog('info', 'Triggering guest hardware reset...');
    this.expectGuestReboot();
    try {
      this.v86Instance.restart();
      this.setStatus('booting');
    } catch (err: any) {
      this.addLog('error', `Error restarting emulator: ${err?.message}`);
    }
  }

  public async destroy(): Promise<void> {
    this.bootGeneration += 1;
    this.setDownloadProgress(null);
    this.lastError = null;
    this.isOperationLocked = false;
    this.activeOperation = null;
    if (this.v86Instance) this.addLog('info', 'Destroying emulator instance and freeing resources...');
    await this.releaseInstance();
    this.setStatus('idle');
  }

  /** The shells are about to disappear; they report ready again once the guest is back. */
  private expectGuestReboot(): void {
    this.terminalPort.markNotReady();
    this.agentPort.markNotReady();
  }

  public reportError(message: string): void {
    this.lastError = message;
    this.addLog('error', message);
    this.setStatus('error');
  }

  public static readonly ALLOWED_GUEST_APPS: Record<string, string> = {
    'aterm': 'DISPLAY=:0 aterm &',
    'editor': 'DISPLAY=:0 editor &',
    'cpanel': 'DISPLAY=:0 cpanel &',
    'apps': 'DISPLAY=:0 apps &',
    'mnttool': 'DISPLAY=:0 mnttool &',
    'services': 'DISPLAY=:0 services &',
    'flrun': 'DISPLAY=:0 flrun &',
  };

  /**
   * Securely launches a registered guest application by key using the allowlist.
   */
  public launchRegisteredGuestApp(appKey: string): boolean {
    const cmd = EmulatorManager.ALLOWED_GUEST_APPS[appKey];
    if (!cmd) {
      this.addLog('warn', `Untrusted or unlisted guest application key: '${appKey}'.`);
      return false;
    }
    return this.launchGuestApp(cmd);
  }

  /**
   * Dispatches an application launch command to the genuine Linux guest.
   * If the emulator is running, the command is forwarded to the guest environment.
   */
  public launchGuestApp(command: string): boolean {
    if (!command || typeof command !== 'string' || !command.trim()) {
      this.addLog('warn', 'Cannot launch empty guest application command.');
      return false;
    }
    if (this.status !== 'running' || !this.v86Instance) {
      this.addLog('warn', `Cannot launch guest application '${command}': emulator is in status '${this.status}'.`);
      return false;
    }
    try {
      this.agentPort.send(`( ${command.trim()} ) </dev/null >/dev/null 2>&1\n`);
      this.addLog('info', `Dispatched guest application launch command: ${command.trim()}`);
      return true;
    } catch (err: unknown) {
      this.addLog('warn', `Failed to dispatch guest command: ${describeError(err)}`);
      return false;
    }
  }

  /**
   * Captures an in-memory snapshot of the current virtual machine state.
   * Returns an ArrayBuffer containing CPU registers, RAM, device states, and instruction counter.
   */
  public async saveState(): Promise<ArrayBuffer | null> {
    if (!this.v86Instance || typeof this.v86Instance.save_state !== 'function') {
      this.addLog('warn', 'saveState failed: emulator is not active.');
      return null;
    }
    try {
      this.addLog('info', 'Serializing virtual machine snapshot state...');
      const state = await this.v86Instance.save_state();
      this.addLog('info', `Snapshot state saved successfully (${state.byteLength} bytes).`);
      return state;
    } catch (e: any) {
      this.addLog('error', `Failed to save virtual machine state: ${e?.message || e}`);
      return null;
    }
  }

  /**
   * Restores virtual machine state from an in-memory snapshot ArrayBuffer.
   */
  public async restoreState(state: ArrayBuffer): Promise<boolean> {
    if (!this.v86Instance || typeof this.v86Instance.restore_state !== 'function') {
      this.addLog('warn', 'restoreState failed: emulator is not active.');
      return false;
    }
    try {
      this.addLog('info', `Restoring virtual machine state from snapshot (${state.byteLength} bytes)...`);
      await this.v86Instance.restore_state(state);
      this.addLog('info', 'Virtual machine snapshot restored successfully.');
      return true;
    } catch (e: any) {
      this.addLog('error', `Failed to restore virtual machine state: ${e?.message || e}`);
      return false;
    }
  }

  /**
   * Captures the running VM state and persists it to IndexedDB with metadata and SHA-256 integrity hash.
   */
  public async captureAndSaveSnapshot(
    name: string,
    description?: string,
    tags?: string[]
  ): Promise<SnapshotMetadata> {
    if (this.isOperationLocked) {
      throw new OperationLockedError('captureSnapshot', this.activeOperation || 'unknown');
    }
    if (this.status !== 'running' || !this.v86Instance) {
      throw new Error(`Cannot capture snapshot: emulator is not running (current state: ${this.status})`);
    }

    this.isOperationLocked = true;
    this.activeOperation = 'capturing';
    this.setStatus('capturing');
    this.addLog('info', `Capturing VM snapshot: "${name}"...`);

    try {
      const stateBuffer = await this.v86Instance.save_state();
      const hwHash = computeHardwareConfigHash(this.config);
      const storage = SnapshotStorage.getInstance();
      const meta = await storage.saveSnapshot({
        name,
        description,
        data: stateBuffer,
        hardwareConfigHash: hwHash,
        displayResolution: this.screenDimensions,
        tags,
      });

      this.addLog(
        'info',
        `Snapshot "${meta.name}" saved to IndexedDB (${(meta.byteLength / 1024 / 1024).toFixed(2)} MB, SHA-256: ${meta.sha256Checksum.slice(0, 12)}...)`
      );
      return meta;
    } catch (err: any) {
      this.addLog('error', `Failed to capture and save snapshot: ${err?.message || err}`);
      throw err;
    } finally {
      this.isOperationLocked = false;
      this.activeOperation = null;
      this.setStatus('running');
    }
  }

  /**
   * Restores a previously saved snapshot from IndexedDB by ID.
   * Enforces strict hardware configuration parity check and SHA-256 checksum verification.
   */
  public async restoreSnapshotById(id: string): Promise<boolean> {
    if (this.isOperationLocked) {
      throw new OperationLockedError('restoreSnapshot', this.activeOperation || 'unknown');
    }

    const previousStatus = this.status;
    this.isOperationLocked = true;
    this.activeOperation = 'restoring';
    this.addLog('info', `Restoring snapshot ID: ${id}...`);

    try {
      const storage = SnapshotStorage.getInstance();
      const record = await storage.getSnapshot(id, { verifyChecksum: true });
      const currentHash = computeHardwareConfigHash(this.config);

      if (!validateHardwareCompatibility(record.metadata.hardwareConfigHash, currentHash)) {
        throw new HardwareMismatchError(id, record.metadata.hardwareConfigHash, currentHash);
      }

      if (this.v86Instance && previousStatus === 'running') {
        this.setStatus('restoring');
        await this.v86Instance.restore_state(record.data);
        this.screenDimensions = record.metadata.displayResolution;
        await this.wakeShellsAfterRestore(this.v86Instance);
        this.setStatus('running');
        this.addLog('info', `Snapshot "${record.metadata.name}" restored in-place into active VM.`);
      } else {
        // VM is not running; boot fresh instance directly from snapshot
        await this.boot(record.data);
        if (this.getStatus() !== 'running') {
          throw new Error(this.lastError ?? 'the virtual machine did not start');
        }
      }

      return true;
    } catch (err: any) {
      this.addLog('error', `Failed to restore snapshot: ${err?.message || err}`);
      if (this.status === 'restoring') this.setStatus('running');
      throw err;
    } finally {
      this.isOperationLocked = false;
      this.activeOperation = null;
    }
  }

  /**
   * Restores virtual machine state directly from an in-memory buffer.
   */
  public async restoreFromBuffer(buffer: ArrayBuffer): Promise<boolean> {
    if (this.v86Instance && this.status === 'running') {
      const restored = await this.restoreState(buffer);
      if (restored) await this.wakeShellsAfterRestore(this.v86Instance);
      return restored;
    }
    await this.boot(buffer);
    return this.getStatus() === 'running';
  }

  /**
   * Initiates graceful guest operating system shutdown via guest command (sudo poweroff),
   * awaiting VM halt or safely falling back to forced teardown.
   */
  public async gracefulShutdown(timeoutMs: number = 8000): Promise<boolean> {
    if (this.isOperationLocked) {
      throw new OperationLockedError('gracefulShutdown', this.activeOperation || 'unknown');
    }
    if (this.status === 'idle' || this.status === 'stopped') {
      return true;
    }

    this.isOperationLocked = true;
    this.activeOperation = 'shutting-down';
    this.setStatus('shutting-down');
    this.addLog('info', 'Initiating graceful guest Linux shutdown (sudo poweroff)...');

    try {
      if (this.v86Instance) this.agentPort.send('sudo poweroff\n');

      const stoppedPromise = new Promise<boolean>((resolve) => {
        const cleanupListener = this.onStateChange((state) => {
          if (state === 'stopped') {
            cleanupListener();
            resolve(true);
          }
        });
        setTimeout(() => {
          cleanupListener();
          resolve(false);
        }, timeoutMs);
      });

      const didStopCleanly = await stoppedPromise;
      if (!didStopCleanly) {
        this.addLog('warn', 'Graceful shutdown timed out; forcing emulator stop.');
        await this.stop();
      }

      await this.destroy();
      this.addLog('info', 'Guest system shut down and resources freed.');
      return true;
    } catch (err: any) {
      this.addLog('error', `Error during graceful shutdown: ${err?.message || err}`);
      await this.destroy();
      return false;
    } finally {
      this.isOperationLocked = false;
      this.activeOperation = null;
      this.setStatus('stopped');
    }
  }

  /**
   * Safely restarts the guest environment. Supports both guest OS reboot ('sudo reboot')
   * and clean emulator reset.
   */
  public async safeRestart(mode: 'guest-reboot' | 'emulator-reset' = 'guest-reboot'): Promise<boolean> {
    if (this.isOperationLocked) {
      throw new OperationLockedError('safeRestart', this.activeOperation || 'unknown');
    }

    // Read these before the status changes: only a live shell can reboot the guest itself.
    const canRebootGuest = this.status === 'running' && this.agentPort.getIsReady();
    this.isOperationLocked = true;
    this.activeOperation = 'restarting';
    this.setStatus('restarting');
    this.addLog('info', `Triggering safe restart (mode: ${mode})...`);

    try {
      if (mode === 'guest-reboot' && canRebootGuest) {
        this.agentPort.send('sudo reboot\n');
        this.expectGuestReboot();
        this.setStatus('booting');
        return true;
      }

      if (this.v86Instance) {
        this.expectGuestReboot();
        this.v86Instance.restart();
        this.setStatus('booting');
        return true;
      }

      this.setStatus('idle');
      await this.boot();
      return this.getStatus() !== 'error';
    } catch (err: any) {
      this.addLog('error', `Failed to restart: ${err?.message || err}`);
      this.setStatus('error');
      return false;
    } finally {
      this.isOperationLocked = false;
      this.activeOperation = null;
    }
  }

  /** Only a focused Linux screen may receive keys; otherwise typing in other apps would reach the guest. */
  public setKeyboardCapture(enabled: boolean): void {
    this.isKeyboardCaptured = enabled;
    this.v86Instance?.keyboard_set_status?.(enabled);
  }

  public lockMouse(): void {
    if (this.v86Instance && typeof this.v86Instance.lock_mouse === 'function') {
      try {
        this.v86Instance.lock_mouse();
      } catch (e: any) {
        this.addLog('warn', `Mouse lock: ${e?.message || e}`);
      }
    }
  }

  public goFullscreen(): void {
    if (this.v86Instance && typeof this.v86Instance.screen_go_fullscreen === 'function') {
      try {
        this.v86Instance.screen_go_fullscreen();
      } catch (e: any) {
        this.addLog('warn', `Fullscreen: ${e?.message || e}`);
      }
    }
  }

  // Listener subscriptions
  public onStateChange(listener: StateChangeListener): () => void {
    this.stateListeners.add(listener);
    listener(this.status);
    return () => this.stateListeners.delete(listener);
  }

  public onLog(listener: LogListener): () => void {
    this.logListeners.add(listener);
    return () => this.logListeners.delete(listener);
  }

  private setDownloadProgress(progress: DownloadProgress | null): void {
    this.downloadProgress = progress;
    this.progressListeners.forEach((fn) => fn(progress));
  }

  /** The image download in progress, or null when nothing is being downloaded. */
  public getDownloadProgress(): DownloadProgress | null {
    return this.downloadProgress;
  }

  public onProgress(listener: ProgressListener): () => void {
    this.progressListeners.add(listener);
    return () => this.progressListeners.delete(listener);
  }

  public onScreenSize(listener: ScreenSizeListener): () => void {
    this.screenSizeListeners.add(listener);
    return () => this.screenSizeListeners.delete(listener);
  }

  private setStatus(status: EmulatorStatus): void {
    if (this.status === status) return;
    this.status = status;
    this.stateListeners.forEach((fn) => fn(status));
  }

  private addLog(level: LogLevel, message: string): void {
    const entry: EmulatorLogEntry = {
      id: Math.random().toString(36).substring(2, 9),
      timestamp: Date.now(),
      level,
      message,
    };
    this.logs.push(entry);
    if (this.logs.length > 500) {
      this.logs.shift();
    }
    this.logListeners.forEach((fn) => fn(entry));
  }
}
