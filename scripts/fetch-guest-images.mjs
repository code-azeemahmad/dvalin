/**
 * Downloads the Tiny Core Linux ISO images, which are too large for the repository, into
 * public/assets/linux and verifies them. Usage: node scripts/fetch-guest-images.mjs
 *
 * The files come from a mirror, so the pinned SHA-256 checksum is what makes them trustworthy.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SOURCE = 'https://distro.ibiblio.org/tinycorelinux/17.x/x86/release/';
const DOWNLOAD_TIMEOUT_MS = 600_000;
const TARGET_DIRECTORY = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public/assets/linux');

// The app checks its downloads against the same list
const IMAGE_LIST = new URL('../src/features/emulator/boot/guestImages.json', import.meta.url);

export const GUEST_IMAGES = Object.entries(JSON.parse(await fs.readFile(IMAGE_LIST, 'utf8'))).map(([file, { sha256 }]) => ({ file, sha256 }));

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

async function readIfPresent(file) {
  try {
    return await fs.readFile(file);
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

/**
 * @param {{ file: string, sha256: string }} image
 * @param {string} directory
 * @param {typeof fetch} fetchFile
 * @returns {Promise<'present' | 'downloaded'>}
 */
export async function ensureGuestImage(image, directory, fetchFile = fetch) {
  const target = path.join(directory, image.file);
  const existing = await readIfPresent(target);
  if (existing) {
    if (sha256(existing) === image.sha256) return 'present';
    throw new Error(`${target} has the wrong checksum. Move or delete it, then run this again.`);
  }

  const response = await fetchFile(SOURCE + image.file, { signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS) });
  if (!response.ok) throw new Error(`Downloading ${image.file} failed with HTTP ${response.status}.`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const actual = sha256(bytes);
  if (actual !== image.sha256) {
    throw new Error(`${image.file} was not saved: expected SHA-256 ${image.sha256}, received ${actual}.`);
  }

  await fs.mkdir(directory, { recursive: true });
  await fs.writeFile(target, bytes);
  return 'downloaded';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const image of GUEST_IMAGES) {
    console.log(`${image.file}: ${await ensureGuestImage(image, TARGET_DIRECTORY)}, checksum verified`);
  }
}
