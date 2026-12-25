import { isWebUrl, PROXY_URL } from './browserFrame';

export const HOME_URL = 'dvalin://welcome';
const SEARCH_PREFIX = 'dvalin://search?q=';
const ARCHIVE_PREFIX = 'https://web.archive.org/web/';

/** The first year the Internet Archive has copies of. */
export const FIRST_ARCHIVE_YEAR = 1996;

/** Sites that allow being shown inside another page. Others need the proxy or a saved copy. */
const FRAMEABLE_HOSTS = ['wikipedia.org', 'wiby.org', 'wttr.in', 'gutenberg.org', 'tinycorelinux.net', 'web.archive.org', 'lite.cnn.com'];

export type Route = 'proxy' | 'direct' | 'archive';

export interface RouteRequest {
  url: string;
  /** null means today */
  year: number | null;
  hasProxy: boolean;
  /** The user asked to open the site itself, although it may refuse to be framed. */
  preferDirect: boolean;
  /** Whether this app itself was opened over https */
  isSecurePage: boolean;
}

export const isInternal = (address: string): boolean => address.startsWith('dvalin://');

export function toAddress(typed: string): string {
  const text = typed.trim();
  if (!text) return HOME_URL;
  if (isInternal(text) || (/^https?:\/\//i.test(text) && isWebUrl(text))) return text;
  if (/^[^\s:/?#@]+\.[^\s:/?#@.]+(:\d+)?([/?#]\S*)?$/.test(text) && isWebUrl(`https://${text}`)) return `https://${text}`;
  return `${SEARCH_PREFIX}${encodeURIComponent(text)}`;
}

export function readSearchQuery(address: string): string | null {
  return address.startsWith(SEARCH_PREFIX) ? decodeURIComponent(address.slice(SEARCH_PREFIX.length)) : null;
}

export interface LinkTarget {
  url: string;
  year?: number;
}

/** Turns a link inside a saved copy into the page and year it leads to. */
export function resolveLink(link: string): LinkTarget {
  const archived = /^https?:\/\/web\.archive\.org\/web\/(\d{4})\d*[a-z_]*\/(https?:\/\/.+)$/i.exec(link);
  return archived && isWebUrl(archived[2]) ? { url: archived[2], year: Number(archived[1]) } : { url: link };
}

function allowsFraming(url: string): boolean {
  const { hostname } = new URL(url);
  return FRAMEABLE_HOSTS.some((host) => hostname === host || hostname.endsWith(`.${host}`));
}

export function chooseRoute({ url, year, hasProxy, preferDirect, isSecurePage }: RouteRequest): Route {
  if (year !== null) return 'archive';
  if (hasProxy && !preferDirect) return 'proxy';
  // The host browser blocks http pages inside an https page
  if (isSecurePage && new URL(url).protocol === 'http:') return 'archive';
  return preferDirect || allowsFraming(url) ? 'direct' : 'archive';
}

export function getFrameSource(url: string, route: Route, year: number | null, hasProxy: boolean): string {
  // "2" is the archive's shorthand for the latest copy, "if_" leaves out its toolbar
  const target = route === 'archive' ? `${ARCHIVE_PREFIX}${year ?? 2}if_/${url}` : url;
  return hasProxy && route !== 'direct' ? `${PROXY_URL}?url=${encodeURIComponent(target)}` : target;
}
