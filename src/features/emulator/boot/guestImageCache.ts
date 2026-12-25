import { computeSha256 } from '@/services/persistence/SnapshotValidation';
import type { LogLevel } from '../types';
import guestImages from './guestImages.json';
import { loadAsset, type AssetProgressListener } from './loadAsset';

type BootLog = (level: LogLevel, message: string) => void;

const CACHE_NAME = 'webos-guest-images';
const KNOWN_IMAGES: Readonly<Record<string, { sha256: string; bytes: number } | undefined>> = guestImages;

const toMessage = (error: unknown): string => (error instanceof Error ? error.message : String(error));
const matches = async (bytes: Uint8Array, checksum: string): Promise<boolean> =>
  (await computeSha256(bytes.buffer as ArrayBuffer)) === checksum;

/** Storage is only an optimisation: private windows and blocked storage must not stop Linux from starting. */
async function openCache(onLog: BootLog): Promise<Cache | null> {
  if (typeof caches === 'undefined') return null;
  try {
    return await caches.open(CACHE_NAME);
  } catch (error: unknown) {
    onLog('warn', `Browser storage is unavailable, so Linux is downloaded on each visit: ${toMessage(error)}`);
    return null;
  }
}

async function readStored(cache: Cache, key: string, checksum: string, onLog: BootLog): Promise<Uint8Array | null> {
  try {
    const response = await cache.match(key);
    if (!response) return null;
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (await matches(bytes, checksum)) return bytes;
    onLog('warn', 'The stored Linux image is damaged. Downloading it again.');
    await cache.delete(key);
  } catch (error: unknown) {
    onLog('warn', `The stored Linux image could not be read: ${toMessage(error)}`);
  }
  return null;
}

/** Stores the image and removes older versions of the same file. */
async function store(cache: Cache, key: string, bytes: Uint8Array, onLog: BootLog): Promise<void> {
  try {
    const file = key.split('?')[0];
    for (const request of await cache.keys()) {
      if (request.url.split('?')[0] === file) await cache.delete(request);
    }
    await cache.put(key, new Response(bytes as Uint8Array<ArrayBuffer>));
    onLog('info', 'Linux image stored in this browser for the next visit.');
  } catch (error: unknown) {
    onLog('warn', `The Linux image could not be stored, so the next visit downloads it again: ${toMessage(error)}`);
  }
}

/**
 * Returns a guest ISO from browser storage, or downloads, verifies and stores it.
 * The checksum is part of the key, so a new image version is never mistaken for the old one.
 */
export async function loadGuestImage(url: string, onProgress: AssetProgressListener, onLog: BootLog): Promise<Uint8Array> {
  const known = KNOWN_IMAGES[url.split('/').pop() ?? ''];
  // Browsers offer SHA-256 and Cache Storage only on HTTPS and localhost.
  if (!known || !globalThis.crypto?.subtle) return loadAsset(url, onProgress);
  const checksum = known.sha256;

  const key = `${new URL(url, globalThis.location?.href).href}?sha256=${checksum}`;
  const cache = await openCache(onLog);
  const stored = cache && (await readStored(cache, key, checksum, onLog));
  if (stored) {
    onLog('info', 'Linux image loaded from browser storage.');
    return stored;
  }

  // Hosts such as GitHub Pages compress the file and report the compressed size, so use the known one
  const bytes = await loadAsset(url, (loaded) => onProgress(loaded, known.bytes));
  if (!(await matches(bytes, checksum))) {
    throw new Error(`The downloaded Linux image ${url} has the wrong checksum. Reload the page to try again.`);
  }
  if (cache) await store(cache, key, bytes, onLog);
  return bytes;
}
