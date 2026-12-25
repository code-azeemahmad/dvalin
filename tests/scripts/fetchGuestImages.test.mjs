// @vitest-environment node
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ensureGuestImage } from '../../scripts/fetch-guest-images.mjs';

const content = 'genuine image';
const image = { file: 'Test.iso', sha256: createHash('sha256').update(content).digest('hex') };
const respond = (body, status = 200) => vi.fn(async () => new Response(body, { status }));

let directory;
beforeEach(async () => { directory = await fs.mkdtemp(path.join(os.tmpdir(), 'guest-images-')); });
afterEach(() => fs.rm(directory, { recursive: true }));

describe('ensureGuestImage', () => {
  it('downloads and saves a missing image, then keeps it', async () => {
    const fetchFile = respond(content);
    expect(await ensureGuestImage(image, directory, fetchFile)).toBe('downloaded');
    expect(await fs.readFile(path.join(directory, image.file), 'utf8')).toBe(content);
    expect(await ensureGuestImage(image, directory, fetchFile)).toBe('present');
    expect(fetchFile).toHaveBeenCalledTimes(1);
  });

  it('does not save a download with the wrong checksum', async () => {
    await expect(ensureGuestImage(image, directory, respond('tampered'))).rejects.toThrow('was not saved');
    expect(await fs.readdir(directory)).toEqual([]);
  });

  it('fails on an HTTP error', async () => {
    await expect(ensureGuestImage(image, directory, respond('missing', 404))).rejects.toThrow('HTTP 404');
  });

  it('reports a wrong local file without replacing it', async () => {
    const target = path.join(directory, image.file);
    await fs.writeFile(target, 'something else');
    const fetchFile = respond(content);
    await expect(ensureGuestImage(image, directory, fetchFile)).rejects.toThrow('wrong checksum');
    expect(await fs.readFile(target, 'utf8')).toBe('something else');
    expect(fetchFile).not.toHaveBeenCalled();
  });
});
