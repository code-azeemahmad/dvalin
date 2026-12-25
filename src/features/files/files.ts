import type { EditorDocument } from '@/features/editor/documentStore';
import { Wallpaper, WALLPAPERS } from '@/features/desktop/wallpapers';
import { getStepMs, MUSIC_TRACKS, MusicTrack, TRACK_STEPS } from '@/features/music/tracks';

export type Place = 'Documents' | 'Pictures' | 'Music';
export const PLACES: readonly Place[] = ['Documents', 'Pictures', 'Music'];

interface FileBase {
  /** Unique among all places */
  id: string;
  name: string;
  place: Place;
  kind: string;
}

/** Everything the File Explorer shows really exists in the desktop. */
export type FileItem = FileBase &
  (
    | { type: 'document'; bytes: number; document: EditorDocument }
    | { type: 'picture'; bytes: number; wallpaper: Wallpaper }
    | { type: 'track'; seconds: number; track: MusicTrack }
  );

export type SortKey = 'name' | 'kind' | 'size';
export interface Sorting {
  key: SortKey;
  isDescending: boolean;
}

const PICTURES: readonly FileItem[] = WALLPAPERS.map((wallpaper) => ({
  id: `picture:${wallpaper.url}`, name: wallpaper.name, place: 'Pictures', kind: 'Wallpaper', type: 'picture', bytes: wallpaper.bytes, wallpaper,
}));

const TRACKS: readonly FileItem[] = MUSIC_TRACKS.map((track) => ({
  id: `track:${track.id}`, name: track.name, place: 'Music', kind: 'Disc', type: 'track', seconds: (TRACK_STEPS * getStepMs(track)) / 1000, track,
}));

export function getFiles(documents: readonly EditorDocument[]): readonly FileItem[] {
  const encoder = new TextEncoder();
  const texts = documents.map((document): FileItem => ({
    id: `document:${document.id}`, name: document.title, place: 'Documents', kind: 'Text', type: 'document', bytes: encoder.encode(document.content).length, document,
  }));
  return [...texts, ...PICTURES, ...TRACKS];
}

const getSize = (item: FileItem): number => (item.type === 'track' ? item.seconds : item.bytes);

const compareNames = (a: FileItem, b: FileItem): number => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });

const COMPARE: Record<SortKey, (a: FileItem, b: FileItem) => number> = {
  name: compareNames,
  kind: (a, b) => a.kind.localeCompare(b.kind) || compareNames(a, b),
  size: (a, b) => getSize(a) - getSize(b) || compareNames(a, b),
};

/** A search looks in every place; without one, only the open place is shown. */
export function selectFiles(files: readonly FileItem[], place: Place, search: string, { key, isDescending }: Sorting): readonly FileItem[] {
  const query = search.trim().toLowerCase();
  const found = files.filter((item) => (query ? item.name.toLowerCase().includes(query) : item.place === place));
  const sorted = found.sort(COMPARE[key]);
  return isDescending ? sorted.reverse() : sorted;
}

const KILOBYTE = 1024;

export function describeSize(item: FileItem): string {
  if (item.type === 'track') return `${Math.round(item.seconds)} seconds`;
  if (item.bytes < KILOBYTE) return `${item.bytes} bytes`;
  return `${(item.bytes / KILOBYTE).toFixed(item.bytes < 10 * KILOBYTE ? 1 : 0)} KB`;
}
