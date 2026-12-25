export type ProxyAvailability = 'checking' | 'available' | 'unavailable';

export const PROXY_URL = '/api/proxy';

/** Only the dev and preview servers have a proxy; static hosting may answer any path with index.html. */
export async function detectProxy(): Promise<ProxyAvailability> {
  try {
    const response = await fetch(`${PROXY_URL}?probe=1`);
    return response.headers.get('X-WebOS-Proxy') === '1' ? 'available' : 'unavailable';
  } catch {
    return 'unavailable';
  }
}

export function isWebUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

/** Returns the address a framed page asks to open, or null if the message is not from that page. */
export function readNavigation(event: MessageEvent, frame: Window | null | undefined): string | null {
  if (!frame || event.source !== frame) return null;
  const data: unknown = event.data;
  if (typeof data !== 'object' || data === null) return null;
  const { type, url } = data as { type?: unknown; url?: unknown };
  return type === 'WEBOS_NAVIGATE' && isWebUrl(url) ? url : null;
}

const BASE_SANDBOX = 'allow-scripts allow-forms allow-popups allow-modals allow-downloads';

/**
 * A page may keep its own origin (cookies, storage) only when that origin is not this app's.
 * Proxied pages are served from this app's origin, so they never may.
 */
export function getSandbox(url: string, isProxied: boolean, appOrigin: string): string {
  if (isProxied || !isWebUrl(url) || new URL(url).origin === appOrigin) return BASE_SANDBOX;
  return `${BASE_SANDBOX} allow-same-origin`;
}
