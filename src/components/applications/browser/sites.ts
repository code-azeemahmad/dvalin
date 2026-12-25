import type { PixelIconName } from '@/components/shared/PixelIcon';

export interface Site {
  name: string;
  url: string;
  icon: PixelIconName;
}

const TODAY: readonly Site[] = [
  { name: 'Wikipedia', url: 'https://en.m.wikipedia.org/', icon: 'book' },
  { name: 'Hacker News', url: 'https://news.ycombinator.com/', icon: 'chat' },
  { name: 'GitHub', url: 'https://github.com/explore', icon: 'branch' },
  { name: 'NASA', url: 'https://www.nasa.gov/', icon: 'rocket' },
  { name: 'Wiby', url: 'https://wiby.org/', icon: 'lens' },
  { name: 'Gutenberg', url: 'https://www.gutenberg.org/', icon: 'shelf' },
  { name: 'Weather', url: 'https://wttr.in/', icon: 'weather' },
  { name: 'CNN Lite', url: 'https://lite.cnn.com/', icon: 'paper' },
];

/** Sites worth visiting in the past, with the years the Internet Archive has them. */
const PAST: readonly (Site & { from: number; until?: number })[] = [
  { name: 'Yahoo!', url: 'http://www.yahoo.com/', icon: 'star', from: 1996 },
  { name: 'NASA', url: 'http://www.nasa.gov/', icon: 'rocket', from: 1996 },
  { name: 'GeoCities', url: 'http://www.geocities.com/', icon: 'house', from: 1996, until: 2009 },
  { name: 'AltaVista', url: 'http://www.altavista.com/', icon: 'lens', from: 1996, until: 2012 },
  { name: 'Apple', url: 'http://www.apple.com/', icon: 'screen', from: 1996 },
  { name: 'CNN', url: 'http://www.cnn.com/', icon: 'paper', from: 2000 },
  { name: 'Slashdot', url: 'http://slashdot.org/', icon: 'chat', from: 1998 },
  { name: 'Google', url: 'http://www.google.com/', icon: 'lens', from: 1998 },
  { name: 'Wikipedia', url: 'http://www.wikipedia.org/', icon: 'book', from: 2001 },
  { name: 'GitHub', url: 'http://github.com/', icon: 'branch', from: 2008 },
];

const TILE_COUNT = 8;

export function getSites(year: number | null): readonly Site[] {
  if (year === null) return TODAY;
  return PAST.filter(({ from, until }) => from <= year && (until === undefined || year <= until)).slice(-TILE_COUNT);
}
