import { describe, it, expect, vi, afterEach } from 'vitest';
import { EmulatorManager } from '@/features/emulator/EmulatorManager';
import { ResourceMonitoringService } from '@/features/experiments/services/ResourceMonitoringService';
import { parseGuestMetrics } from '@/features/experiments/services/guestMetrics';

const OUTPUT = `uptime: 91.42 80.10
MemTotal:         100832 kB
MemFree:           66924 kB
MemAvailable:      65472 kB
processes: 41
kernel: Linux 6.18.35-tinycore
model name\t: Pentium III (Coppermine)
`;

describe('guest metrics', () => {
  const service = ResourceMonitoringService.getInstance();
  const manager = EmulatorManager.getInstance();
  afterEach(() => {
    service.stop();
    vi.restoreAllMocks();
  });

  it('parses what the guest kernel reports', () => {
    expect(parseGuestMetrics(OUTPUT, 5)).toEqual({
      uptimeSeconds: 91,
      memTotalKb: 100832,
      memFreeKb: 66924,
      memAvailableKb: 65472,
      processCount: 41,
      kernelRelease: 'Linux 6.18.35-tinycore',
      cpuModel: 'Pentium III (Coppermine)',
      source: 'guest-linux',
      timestamp: 5,
    });
  });

  it('refuses to fill in a missing value', () => {
    expect(() => parseGuestMetrics(OUTPUT.replace(/MemFree.*\n/, ''), 0)).toThrow('free memory');
  });

  it('publishes real metrics, or null when the guest cannot be read', async () => {
    vi.spyOn(manager, 'getStatus').mockReturnValue('running');
    const run = vi.spyOn(manager, 'runGuestCommand').mockResolvedValue({ output: OUTPUT, exitCode: 0 });
    const listener = vi.fn();
    const unsubscribe = service.subscribe(listener);

    service.start();
    await vi.waitFor(() => expect(listener.mock.lastCall?.[0]?.processCount).toBe(41));

    run.mockRejectedValue(new Error('not ready'));
    service.resume();
    await vi.waitFor(() => expect(listener.mock.lastCall?.[0]).toBeNull());
    unsubscribe();
  });

  it('stops asking the guest once nobody is watching', () => {
    vi.useFakeTimers();
    vi.spyOn(manager, 'getStatus').mockReturnValue('running');
    const run = vi.spyOn(manager, 'runGuestCommand').mockResolvedValue({ output: OUTPUT, exitCode: 0 });
    const unsubscribe = service.subscribe(() => {});
    service.start();
    unsubscribe();
    run.mockClear();
    vi.advanceTimersByTime(60_000);
    expect(run).not.toHaveBeenCalled();
    vi.useRealTimers();
  });
});
