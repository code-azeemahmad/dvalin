import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createV86Options } from '@/features/emulator/boot/createV86Options';
import { buildGuestIso } from '@/features/emulator/boot/guestBootImage';
import { DEFAULT_EMULATOR_CONFIG } from '@/features/emulator/config';

vi.mock('@/features/emulator/boot/guestBootImage', () => ({ buildGuestIso: vi.fn() }));

const config = { ...DEFAULT_EMULATOR_CONFIG, cdromUrl: 'https://webos.test/assets/linux/Guest.iso' };
const patched = new Uint8Array([9, 9]);
const respond = (status = 200) =>
  vi.stubGlobal('fetch', vi.fn(async () => new Response(new Uint8Array([1, 2, 3, 4]), { status, headers: { 'content-length': '4' } })));

beforeEach(() => {
  vi.mocked(buildGuestIso).mockReturnValue(patched);
});
afterEach(() => vi.unstubAllGlobals());

describe('createV86Options', () => {
  it('boots the prepared image from CD with a second serial port and reports the download', async () => {
    respond();
    const onProgress = vi.fn();
    const options = await createV86Options({ config, screenContainer: null, onLog: vi.fn(), onProgress });

    expect(buildGuestIso).toHaveBeenCalledWith(new Uint8Array([1, 2, 3, 4]));
    expect(options).toMatchObject({ cdrom: { buffer: patched.buffer }, uart1: true, autostart: true });
    expect(options).not.toHaveProperty('initial_state');
    expect(options).not.toHaveProperty('net_device');
    expect(onProgress).toHaveBeenCalledWith(expect.objectContaining({ fileName: 'Guest.iso', loaded: 4, percent: 100 }));
    expect(onProgress).toHaveBeenLastCalledWith(null); // the download is over
  });

  it('reports progress once per percent, not once per network chunk', async () => {
    const chunks = 1000;
    let sent = 0;
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        if (sent++ < chunks) controller.enqueue(new Uint8Array(1));
        else controller.close();
      },
    });
    vi.stubGlobal('fetch', vi.fn(async () => new Response(body, { headers: { 'content-length': String(chunks) } })));
    const onProgress = vi.fn();
    await createV86Options({ config, screenContainer: null, onLog: vi.fn(), onProgress });
    expect(onProgress.mock.calls.length).toBeGreaterThan(50);
    expect(onProgress.mock.calls.length).toBeLessThan(110);
  });

  it('passes a snapshot and a hard disk on when there are any', async () => {
    respond();
    const initialState = new ArrayBuffer(8);
    const options = await createV86Options({
      config: { ...config, hdaUrl: '/disk.img' }, screenContainer: null, onLog: vi.fn(), initialState, onProgress: vi.fn(),
    });
    expect(options).toMatchObject({ initial_state: { buffer: initialState }, hda: { url: '/disk.img' } });
  });

  it('explains a missing, failed or damaged image', async () => {
    const create = (cdromUrl?: string) =>
      createV86Options({ config: { ...config, cdromUrl }, screenContainer: null, onLog: vi.fn(), onProgress: vi.fn() });
    await expect(create()).rejects.toThrow('No Linux image is configured');
    respond(404);
    await expect(create(config.cdromUrl)).rejects.toThrow('HTTP 404');
    respond();
    vi.mocked(buildGuestIso).mockImplementation(() => { throw new Error('not an ISO'); });
    await expect(create(config.cdromUrl)).rejects.toThrow('missing or damaged: not an ISO');
  });
});
