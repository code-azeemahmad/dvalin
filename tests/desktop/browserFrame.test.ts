import { describe, it, expect, vi, afterEach } from 'vitest';
import { detectProxy, getSandbox, readNavigation } from '@/features/browser/browserFrame';

const frame = {} as Window;
const message = (source: unknown, data: unknown): MessageEvent => ({ source, data }) as MessageEvent;

describe('Browser app frame rules', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('accepts navigation only from its own frame and only to web addresses', () => {
    const data = { type: 'WEBOS_NAVIGATE', url: 'https://example.com/a' };
    expect(readNavigation(message(frame, data), frame)).toBe('https://example.com/a');
    expect(readNavigation(message({}, data), frame)).toBeNull();
    expect(readNavigation(message(undefined, data), undefined)).toBeNull();
    for (const url of ['javascript:alert(1)', 'data:text/html,x', 'file:///etc/passwd', 'nope', 7]) {
      expect(readNavigation(message(frame, { ...data, url }), frame)).toBeNull();
    }
    expect(readNavigation(message(frame, null), frame)).toBeNull();
  });

  it("never lets a page run with this app's origin", () => {
    const app = 'http://localhost:5173';
    expect(getSandbox('https://example.com/', true, app)).not.toContain('allow-same-origin');
    expect(getSandbox(`${app}/index.html`, false, app)).not.toContain('allow-same-origin');
    expect(getSandbox('javascript:x', false, app)).not.toContain('allow-same-origin');
    expect(getSandbox('https://example.com/', false, app)).toContain('allow-same-origin');
  });

  it('is not fooled by static hosts that answer every path with index.html', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>', { status: 200 })));
    await expect(detectProxy()).resolves.toBe('unavailable');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204, headers: { 'X-WebOS-Proxy': '1' } })));
    await expect(detectProxy()).resolves.toBe('available');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
    await expect(detectProxy()).resolves.toBe('unavailable');
  });
});
