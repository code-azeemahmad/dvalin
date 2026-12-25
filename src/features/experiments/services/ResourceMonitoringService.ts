import { GuestResourceMetrics, HostResourceMetrics } from '../types/ExperimentTypes';
import { EmulatorManager } from '@/features/emulator/EmulatorManager';
import { GUEST_METRICS_COMMAND, parseGuestMetrics } from './guestMetrics';

export type MetricsListener = (guest: GuestResourceMetrics | null, host: HostResourceMetrics) => void;

/**
 * Service providing bounded, periodic sampling of guest Linux and host browser resources.
 * Strictly distinguishes guest kernel metrics from host browser metrics.
 */
export class ResourceMonitoringService {
  private static instance: ResourceMonitoringService | null = null;
  private intervalTimer: ReturnType<typeof setInterval> | null = null;
  private isSampling: boolean = false;
  private isPaused: boolean = false;
  private refreshIntervalMs: number = 3000;
  private listeners = new Set<MetricsListener>();

  private lastGuestMetrics: GuestResourceMetrics | null = null;
  private lastHostMetrics: HostResourceMetrics = {
    jsHeapUsedMb: 0,
    screenResolution: '1024x768',
    source: 'host-browser',
    timestamp: Date.now(),
  };

  private constructor() {}

  public static getInstance(): ResourceMonitoringService {
    if (!ResourceMonitoringService.instance) {
      ResourceMonitoringService.instance = new ResourceMonitoringService();
    }
    return ResourceMonitoringService.instance;
  }

  public start(intervalMs: number = 3000): void {
    this.refreshIntervalMs = Math.max(1000, intervalMs);
    this.isPaused = false;
    this.stop();

    this.sampleMetrics();
    this.intervalTimer = setInterval(() => {
      if (!this.isPaused) {
        this.sampleMetrics();
      }
    }, this.refreshIntervalMs);
  }

  public stop(): void {
    if (this.intervalTimer) {
      clearInterval(this.intervalTimer);
      this.intervalTimer = null;
    }
  }

  public pause(): void {
    this.isPaused = true;
  }

  public resume(): void {
    this.isPaused = false;
    this.sampleMetrics();
  }

  public getIsPaused(): boolean {
    return this.isPaused;
  }

  public subscribe(listener: MetricsListener): () => void {
    this.listeners.add(listener);
    listener(this.lastGuestMetrics, this.lastHostMetrics);
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0) this.stop();
    };
  }

  private async sampleMetrics(): Promise<void> {
    if (this.isSampling) return;
    this.isSampling = true;
    try {
      this.sampleHost();
      this.lastGuestMetrics = await this.sampleGuest();
      this.notifyListeners();
    } finally {
      this.isSampling = false;
    }
  }

  private sampleHost(): void {
    const manager = EmulatorManager.getInstance();

    let jsHeapUsedMb = 0;
    if (typeof performance !== 'undefined' && (performance as any).memory) {
      jsHeapUsedMb = Math.round((performance as any).memory.usedJSHeapSize / 1024 / 1024);
    }
    const dims = manager.getScreenDimensions();

    this.lastHostMetrics = {
      jsHeapUsedMb,
      screenResolution: `${dims.width}x${dims.height} @ ${dims.bpp}bpp`,
      source: 'host-browser',
      timestamp: Date.now(),
    };
  }

  /** Returns null when the guest cannot be read. */
  private async sampleGuest(): Promise<GuestResourceMetrics | null> {
    const manager = EmulatorManager.getInstance();
    if (manager.getStatus() !== 'running') return null;
    try {
      const { output } = await manager.runGuestCommand(GUEST_METRICS_COMMAND);
      return parseGuestMetrics(output, Date.now());
    } catch {
      // Not ready or restarting. The view says so, and the next sample tries again.
      return null;
    }
  }

  private notifyListeners(): void {
    this.listeners.forEach((fn) => fn(this.lastGuestMetrics, this.lastHostMetrics));
  }
}
