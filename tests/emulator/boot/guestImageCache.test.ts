import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadGuestImage } from '@/features/emulator/boot/guestImageCache';
import { computeSha256 } from '@/services/persistence/SnapshotValidation';

const pins = vi.hoisted(() => ({}) as Record<string, { sha256: string; bytes: number }>);
vi.mock('@/features/emulator/boot/guestImages.json', () => ({ default: pins }));

const URL_ = 'https://webos.test/assets/linux/Guest.iso';
const image = new Uint8Array([1, 2, 3, 4]);
const other = new Uint8Array([5, 6]);

/** Behaves like Cache Storage for the calls the app makes. */
class FakeCache {
  public readonly entries = new Map<string, Uint8Array<ArrayBuffer>>();
  public putError: Error | null = null;
  public match = async (key: string) => (this.entries.has(key) ? new Response(this.entries.get(key)) : undefined);
  public put = async (key: string, response: Response) => {
    if (this.putError) throw this.putError;
    this.entries.set(key, new Uint8Array(await response.arrayBuffer()));
  };
  public keys = async () => [...this.entries.keys()].map((url) => ({ url }));
  public delete = async (key: string | { url: string }) => this.entries.delete(typeof key === 'string' ? key : key.url);
}

let cache: FakeCache;
let fetchImage: ReturnType<typeof vi.fn>;
const onLog = vi.fn();
const load = (onProgress = vi.fn()) => loadGuestImage(URL_, onProgress, onLog);

beforeEach(async () => {
  cache = new FakeCache();
  fetchImage = vi.fn(async () => new Response(image, { headers: { 'content-length': '4' } }));
  vi.stubGlobal('fetch', fetchImage);
  vi.stubGlobal('caches', { open: async () => cache });
  pins['Guest.iso'] = { sha256: await computeSha256(image.slice().buffer), bytes: image.length };
  onLog.mockClear();
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('loadGuestImage', () => {
  it('downloads once, then uses the stored copy without reporting a download', async () => {
    expect(await load()).toEqual(image);
    const onProgress = vi.fn();
    expect(await load(onProgress)).toEqual(image);
    expect(fetchImage).toHaveBeenCalledTimes(1);
    expect(onProgress).not.toHaveBeenCalled();
  });

  it('reports the real size when the server sends the compressed size', async () => {
    fetchImage.mockImplementation(async () => new Response(image, { headers: { 'content-length': '3', 'content-encoding': 'gzip' } }));
    const onProgress = vi.fn();
    await load(onProgress);
    expect(onProgress).toHaveBeenLastCalledWith(4, 4);
  });

  it('downloads a new version and removes the old copy, but keeps other images', async () => {
    await load();
    cache.entries.set('https://webos.test/assets/linux/Other.iso?sha256=x', other);
    fetchImage.mockImplementation(async () => new Response(other));
    pins['Guest.iso'] = { sha256: await computeSha256(other.slice().buffer), bytes: other.length };

    expect(await load()).toEqual(other);
    expect(cache.entries.size).toBe(2);
    expect([...cache.entries.keys()].some((key) => key.includes(pins['Guest.iso'].sha256))).toBe(true);
  });

  it('replaces a damaged stored copy', async () => {
    await load();
    const [key] = cache.entries.keys();
    cache.entries.set(key, other);
    expect(await load()).toEqual(image);
    expect(cache.entries.get(key)).toEqual(image);
  });

  it('refuses and does not store a download with the wrong checksum', async () => {
    fetchImage.mockImplementation(async () => new Response(other));
    await expect(load()).rejects.toThrow('checksum');
    expect(cache.entries.size).toBe(0);
  });

  it('still returns the image when it cannot be stored', async () => {
    cache.putError = new Error('quota exceeded');
    expect(await load()).toEqual(image);
    expect(onLog).toHaveBeenCalledWith('warn', expect.stringContaining('quota exceeded'));

    vi.stubGlobal('caches', { open: async () => { throw new Error('blocked'); } });
    expect(await load()).toEqual(image);
    vi.stubGlobal('caches', undefined);
    expect(await load()).toEqual(image);
  });

  it('loads an image without a known checksum, but does not store it', async () => {
    delete pins['Guest.iso'];
    expect(await load()).toEqual(image);
    expect(cache.entries.size).toBe(0);
  });
});
