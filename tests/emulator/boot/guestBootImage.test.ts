import { describe, it, expect } from 'vitest';
import { isoHasPath, readIsoFile, replaceIsoFiles } from '@/features/emulator/boot/iso9660';
import { GUEST_OVERLAY_ENTRIES, buildCpioArchive } from '@/features/emulator/boot/initrdOverlay';
import { buildGuestIso } from '@/features/emulator/boot/guestBootImage';

const SECTOR = 2048;
const text = (bytes: Uint8Array | ArrayBuffer): string => new TextDecoder().decode(bytes);

function record(name: string, sector: number, size: number, directory = false): Uint8Array {
  const length = 33 + name.length + ((33 + name.length) % 2);
  const bytes = new Uint8Array(length);
  const view = new DataView(bytes.buffer);
  bytes[0] = length;
  view.setUint32(2, sector, true);
  view.setUint32(10, size, true);
  bytes[25] = directory ? 2 : 0;
  bytes[32] = name.length;
  bytes.set(new TextEncoder().encode(name), 33);
  return bytes;
}

function makeIso(withCde: boolean): Uint8Array {
  const iso = new Uint8Array(26 * SECTOR);
  iso.set(new TextEncoder().encode('CD001'), 16 * SECTOR + 1);
  iso.set(record('\0', 18, SECTOR, true), 16 * SECTOR + 156);
  const put = (sector: number, records: Uint8Array[]): void => {
    let at = sector * SECTOR;
    for (const item of records) {
      iso.set(item, at);
      at += item.length;
    }
  };
  put(18, [record('BOOT', 19, SECTOR * 2, true), ...(withCde ? [record('CDE', 23, SECTOR, true)] : [])]);
  put(19, [record('CORE.GZ;1', 21, 5)]);
  put(20, [record('VMLINUZ.;1', 22, 6), record('ISOLINUX', 24, SECTOR, true)]);
  put(24, [record('ISOLINUX.CFG;1', 25, 4)]);
  iso.set(new TextEncoder().encode('menu'), 25 * SECTOR);
  iso.set(new TextEncoder().encode('initr'), 21 * SECTOR);
  iso.set(new TextEncoder().encode('kernel'), 22 * SECTOR);
  return iso;
}

describe('iso9660 reader', () => {
  it('reads files across directory sectors, ignoring case and version suffixes', () => {
    const iso = makeIso(false);
    expect(text(readIsoFile(iso, '/boot/core.gz'))).toBe('initr');
    expect(text(readIsoFile(iso, '/boot/vmlinuz'))).toBe('kernel');
  });

  it('reports missing paths instead of returning wrong data', () => {
    const iso = makeIso(false);
    expect(isoHasPath(iso, '/cde')).toBe(false);
    expect(isoHasPath(iso, '/boot/core.gz/x')).toBe(false);
    expect(() => readIsoFile(iso, '/boot/nope')).toThrow('File not found');
    expect(() => readIsoFile(iso, '/boot')).toThrow('File not found');
  });

  it('rejects non-ISO and truncated data', () => {
    expect(() => readIsoFile(new Uint8Array(100), '/x')).toThrow('Not an ISO 9660 image');
    expect(() => readIsoFile(new Uint8Array(40000), '/x')).toThrow('Not an ISO 9660 image');
    const iso = makeIso(false);
    expect(() => readIsoFile(iso.slice(0, 22 * SECTOR + 2), '/boot/vmlinuz')).toThrow('truncated');
    expect(() => readIsoFile(iso.slice(0, 19 * SECTOR), '/boot/vmlinuz')).toThrow('truncated');
  });
});

describe('initrd overlay', () => {
  it('writes 4-byte aligned newc entries ending in a trailer', () => {
    const archive = buildCpioArchive([{ path: 'a', mode: 0o755, content: 'hello' }]);
    const raw = text(archive);
    expect(archive.length % 4).toBe(0);
    expect(raw.startsWith('070701')).toBe(true);
    expect(parseInt(raw.slice(14, 22), 16)).toBe(0o100755);
    expect(parseInt(raw.slice(54, 62), 16)).toBe(5);
    expect(raw.slice(112, 117)).toBe('hello');
    expect(raw).toContain('TRAILER!!!');
  });

  it('starts a genuine shell on both serial ports and keeps the stock tty1 login', () => {
    const inittab = GUEST_OVERLAY_ENTRIES.find((entry) => entry.path === 'etc/inittab')?.content ?? '';
    expect(inittab).toMatch(/^ttyS0::respawn:\/sbin\/getty/m);
    expect(inittab).toMatch(/^ttyS1::respawn:\/sbin\/getty/m);
    expect(inittab).toContain('tty1::respawn:/sbin/getty -nl /sbin/autologin 38400 tty1');
  });

  it('never uses a login shell, which would start X on the serial line', () => {
    const scripts = GUEST_OVERLAY_ENTRIES.filter((entry) => entry.path.startsWith('sbin/'));
    expect(scripts).toHaveLength(2);
    for (const script of scripts) expect(script.content).not.toMatch(/login -f|su -|su \w+ -l/);
  });
});

describe('replaceIsoFiles', () => {
  it('replaces files of any size and leaves the rest and the original untouched', () => {
    const iso = makeIso(false);
    const before = iso.slice();
    const large = new Uint8Array(3 * SECTOR + 1).fill(65);
    const patched = replaceIsoFiles(iso, new Map([['/boot/core.gz', large]]));

    expect(readIsoFile(patched, '/boot/core.gz')).toEqual(large);
    expect(text(readIsoFile(patched, '/boot/vmlinuz'))).toBe('kernel');
    expect(patched.length % SECTOR).toBe(0);
    expect(iso).toEqual(before);

    const view = new DataView(patched.buffer);
    const volumeSize = 16 * SECTOR + 80;
    expect(view.getUint32(volumeSize, true)).toBe(patched.length / SECTOR);
    expect(view.getUint32(volumeSize + 4, false)).toBe(patched.length / SECTOR);
  });

  it('refuses to replace a file that does not exist', () => {
    expect(() => replaceIsoFiles(makeIso(false), new Map([['/nope', new Uint8Array(1)]]))).toThrow('File not found');
  });
});

describe('buildGuestIso', () => {
  const config = (iso: Uint8Array): string => text(readIsoFile(iso, '/boot/isolinux/isolinux.cfg'));

  it('keeps the original kernel and initrd bytes and appends the overlay', () => {
    const patched = buildGuestIso(makeIso(false));
    expect(text(readIsoFile(patched, '/boot/vmlinuz'))).toBe('kernel');
    const initrd = text(readIsoFile(patched, '/boot/core.gz'));
    expect(initrd.startsWith(`initr${'\0'.repeat(3)}070701`)).toBe(true);
    expect(initrd).toContain('webos-terminal');
  });

  it('boots without a menu, using cde only for editions that ship GUI extensions', () => {
    expect(config(buildGuestIso(makeIso(false)))).toMatch(/PROMPT 0[\s\S]*APPEND loglevel=3 user=durin host=dvalin\n/);
    expect(config(buildGuestIso(makeIso(true)))).toContain('APPEND loglevel=3 user=durin host=dvalin cde\n');
  });
});
