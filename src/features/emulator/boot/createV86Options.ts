import type { V86Options } from 'v86';
import type { EmulatorConfig, LogLevel, ProgressListener } from '../types';
import { buildGuestIso } from './guestBootImage';
import { loadGuestImage } from './guestImageCache';
import { resolveRuntimeUrl, type AssetProgressListener } from './loadAsset';

interface CreateOptions {
  config: EmulatorConfig;
  screenContainer: HTMLElement | null;
  initialState?: ArrayBuffer;
  /** Receives null when the download is over. */
  onProgress: ProgressListener;
  onLog: (level: LogLevel, message: string) => void;
}

const BYTES_PER_MB = 1024 * 1024;

/** Reports each new percent (or megabyte, if the size is unknown) instead of every network chunk. */
function createProgressReporter(url: string, onProgress: CreateOptions['onProgress']): AssetProgressListener {
  const fileName = url.split('/').pop() ?? url;
  let lastStep = -1;
  return (loaded, total) => {
    const percent = total > 0 ? Math.floor((loaded / total) * 100) : 0;
    const step = total > 0 ? percent : Math.floor(loaded / BYTES_PER_MB);
    if (step === lastStep) return;
    lastStep = step;
    onProgress({ fileName, fileIndex: 0, fileCount: 1, loaded, total, percent });
  };
}

async function loadGuestIso(url: string, { onProgress, onLog }: Pick<CreateOptions, 'onProgress' | 'onLog'>): Promise<Uint8Array> {
  try {
    return await loadGuestImage(url, createProgressReporter(url, onProgress), onLog);
  } finally {
    onProgress(null);
  }
}

/** Describes the virtual machine: it boots from CD and has a second serial port for the agent shell. */
export async function createV86Options({ config, screenContainer, initialState, onProgress, onLog }: CreateOptions): Promise<V86Options> {
  if (!config.cdromUrl) throw new Error('No Linux image is configured.');
  const iso = await loadGuestIso(config.cdromUrl, { onProgress, onLog });

  let guestIso: Uint8Array;
  try {
    guestIso = buildGuestIso(iso);
  } catch (error: unknown) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`The Linux image ${config.cdromUrl} is missing or damaged: ${reason}`);
  }

  return {
    wasm_path: resolveRuntimeUrl(config.wasmPath),
    memory_size: config.memorySize,
    vga_memory_size: config.vgaMemorySize,
    bios: { url: resolveRuntimeUrl(config.biosUrl) },
    vga_bios: { url: resolveRuntimeUrl(config.vgaBiosUrl) },
    cdrom: { buffer: guestIso.buffer as ArrayBuffer },
    uart1: true,
    autostart: true,
    screen_container: screenContainer,
    ...(config.hdaUrl ? { hda: { url: config.hdaUrl } } : {}),
    ...(initialState ? { initial_state: { buffer: initialState } } : {}),
  };
}
