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

function readFrameMessage(event: MessageEvent, frame: Window | null | undefined, type: string): Record<string, unknown> | null {
  if (!frame || event.source !== frame) return null;
  const data: unknown = event.data;
  if (typeof data !== 'object' || data === null) return null;
  return (data as { type?: unknown }).type === type ? (data as Record<string, unknown>) : null;
}

/** Returns the address a framed page asks to open, or null if the message is not from that page. */
export function readNavigation(event: MessageEvent, frame: Window | null | undefined): string | null {
  const url = readFrameMessage(event, frame, 'WEBOS_NAVIGATE')?.url;
  return isWebUrl(url) ? url : null;
}

/** Returns why the proxy could not load the page. */
export function readPageError(event: MessageEvent, frame: Window | null | undefined): string | null {
  const message = readFrameMessage(event, frame, 'WEBOS_ERROR')?.message;
  return typeof message === 'string' ? message.slice(0, 200) : null;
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
