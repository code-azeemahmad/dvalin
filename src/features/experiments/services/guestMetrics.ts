import { GuestResourceMetrics } from '../types/ExperimentTypes';

/** Reads everything the monitor shows straight from the guest kernel. */
export const GUEST_METRICS_COMMAND = [
  'echo "uptime: $(cat /proc/uptime)"',
  'cat /proc/meminfo',
  'echo "processes: $(ls -d /proc/[0-9]* | wc -l)"',
  'echo "kernel: $(uname -sr)"',
  'grep -m1 "model name" /proc/cpuinfo',
].join('; ');

function readField(output: string, pattern: RegExp, name: string): string {
  const value = pattern.exec(output)?.[1]?.trim();
  if (!value) throw new Error(`The guest did not report ${name}.`);
  return value;
}

/** Throws if any value is missing: the monitor must never show a made-up number. */
export function parseGuestMetrics(output: string, timestamp: number): GuestResourceMetrics {
  return {
    uptimeSeconds: Math.round(Number(readField(output, /^uptime: ([\d.]+)/m, 'its uptime'))),
    memTotalKb: Number(readField(output, /^MemTotal:\s+(\d+) kB/m, 'total memory')),
    memFreeKb: Number(readField(output, /^MemFree:\s+(\d+) kB/m, 'free memory')),
    memAvailableKb: Number(readField(output, /^MemAvailable:\s+(\d+) kB/m, 'available memory')),
    processCount: Number(readField(output, /^processes: +(\d+)/m, 'its process count')),
    kernelRelease: readField(output, /^kernel: (.+)$/m, 'its kernel version'),
    cpuModel: readField(output, /^model name\s*: (.+)$/m, 'its CPU model'),
    source: 'guest-linux',
    timestamp,
  };
}
