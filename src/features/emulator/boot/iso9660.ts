/**
 * Minimal ISO 9660 support: read a file from an image, or replace files in a copy of it.
 */

const SECTOR_SIZE = 2048;
const PRIMARY_DESCRIPTOR_OFFSET = 16 * SECTOR_SIZE;
const ROOT_RECORD_OFFSET = PRIMARY_DESCRIPTOR_OFFSET + 156;
const VOLUME_SIZE_OFFSET = PRIMARY_DESCRIPTOR_OFFSET + 80;
const DIRECTORY_FLAG = 0x02;

interface IsoRecord {
  /** Position of the directory record itself. */
  recordOffset: number;
  name: string;
  isDirectory: boolean;
  offset: number;
  size: number;
}

function ascii(bytes: Uint8Array): string {
  return String.fromCharCode(...bytes);
}

function normaliseName(raw: string): string {
  return raw.split(';')[0].replace(/\.$/, '').toLowerCase();
}

function parseRecord(iso: Uint8Array, at: number): IsoRecord {
  const view = new DataView(iso.buffer, iso.byteOffset + at, iso[at]);
  const nameLength = view.getUint8(32);
  return {
    recordOffset: at,
    name: normaliseName(ascii(iso.subarray(at + 33, at + 33 + nameLength))),
    isDirectory: (view.getUint8(25) & DIRECTORY_FLAG) !== 0,
    offset: view.getUint32(2, true) * SECTOR_SIZE,
    size: view.getUint32(10, true),
  };
}

function listDirectory(iso: Uint8Array, directory: IsoRecord): IsoRecord[] {
  const end = directory.offset + directory.size;
  if (end > iso.length) throw new Error('ISO image is truncated: directory lies outside the file.');

  const records: IsoRecord[] = [];
  let at = directory.offset;
  while (at < end) {
    const length = iso[at];
    if (length === 0) {
      // Records never span sectors; the rest of this one is padding.
      at = (Math.floor(at / SECTOR_SIZE) + 1) * SECTOR_SIZE;
      continue;
    }
    records.push(parseRecord(iso, at));
    at += length;
  }
  return records;
}

function findRecord(iso: Uint8Array, path: string): IsoRecord | null {
  if (iso.length < ROOT_RECORD_OFFSET + 34 || ascii(iso.subarray(PRIMARY_DESCRIPTOR_OFFSET + 1, PRIMARY_DESCRIPTOR_OFFSET + 6)) !== 'CD001') {
    throw new Error('Not an ISO 9660 image.');
  }
  let current = parseRecord(iso, ROOT_RECORD_OFFSET);
  for (const part of path.toLowerCase().split('/').filter(Boolean)) {
    if (!current.isDirectory) return null;
    const next = listDirectory(iso, current).find((record) => record.name === part);
    if (!next) return null;
    current = next;
  }
  return current;
}

export function isoHasPath(iso: Uint8Array, path: string): boolean {
  return findRecord(iso, path) !== null;
}

/** Returns a view (not a copy) of a file inside the image. */
export function readIsoFile(iso: Uint8Array, path: string): Uint8Array {
  const record = findRecord(iso, path);
  if (!record || record.isDirectory) throw new Error(`File not found in ISO image: ${path}`);
  if (record.offset + record.size > iso.length) throw new Error(`ISO image is truncated: ${path} is incomplete.`);
  return iso.subarray(record.offset, record.offset + record.size);
}

/** ISO 9660 stores numbers twice: little-endian, then big-endian. */
function writeBothEndian(view: DataView, offset: number, value: number): void {
  view.setUint32(offset, value, true);
  view.setUint32(offset + 4, value, false);
}

/** Returns a new image in which the given files have new contents. The original is not changed. */
export function replaceIsoFiles(iso: Uint8Array, replacements: ReadonlyMap<string, Uint8Array>): Uint8Array {
  const sectorsFor = (bytes: number): number => Math.ceil(bytes / SECTOR_SIZE);
  const addedSectors = [...replacements.values()].reduce((total, content) => total + sectorsFor(content.length), 0);
  let nextSector = sectorsFor(iso.length);
  const result = new Uint8Array((nextSector + addedSectors) * SECTOR_SIZE);
  result.set(iso);
  const view = new DataView(result.buffer);

  for (const [path, content] of replacements) {
    const record = findRecord(iso, path);
    if (!record || record.isDirectory) throw new Error(`File not found in ISO image: ${path}`);
    result.set(content, nextSector * SECTOR_SIZE);
    writeBothEndian(view, record.recordOffset + 2, nextSector);
    writeBothEndian(view, record.recordOffset + 10, content.length);
    nextSector += sectorsFor(content.length);
  }
  writeBothEndian(view, VOLUME_SIZE_OFFSET, nextSector);
  return result;
}
