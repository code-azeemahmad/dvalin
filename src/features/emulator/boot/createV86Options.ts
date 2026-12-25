import type { V86Options } from 'v86';
import type { DownloadProgress, EmulatorConfig } from '../types';
import { buildGuestIso } from './guestBootImage';
import { loadAsset, resolveRuntimeUrl } from './loadAsset';

interface CreateOptions {
  config: EmulatorConfig;
  screenContainer: HTMLElement | null;
  initialState?: ArrayBuffer;
  onProgress: (progress: DownloadProgress) => void;
}

async function loadGuestIso(url: string, onProgress: CreateOptions['onProgress']): Promise<Uint8Array> {
  return loadAsset(url, (loaded, total) =>
    onProgress({
      fileName: url.split('/').pop() ?? url,
      fileIndex: 0,
      fileCount: 1,
      loaded,
      total,
      percent: Math.round((loaded / total) * 100),
    })
  );
}

/** Describes the virtual machine: it boots from CD and has a second serial port for the agent shell. */
export async function createV86Options({ config, screenContainer, initialState, onProgress }: CreateOptions): Promise<V86Options> {
  if (!config.cdromUrl) throw new Error('No Linux image is configured.');
  const iso = await loadGuestIso(config.cdromUrl, onProgress);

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
