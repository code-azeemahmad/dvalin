// @vitest-environment node
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import zlib from 'node:zlib';
import vm from 'node:vm';
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { isPublicAddress } from '../../server/addressPolicy';
import { DEFAULT_POLICY, fetchPublicPage } from '../../server/fetchPublicPage';
import { createProxyHandler, injectNavigation } from '../../server/webProxy';

const listen = (handler: http.RequestListener): Promise<http.Server> =>
  new Promise((resolve) => {
    const server = http.createServer(handler).listen(0, '127.0.0.1', () => resolve(server));
  });
const origin = (server: http.Server): string => `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

describe('address policy', () => {
  it.each([
    '127.0.0.1', '127.8.8.8', '0.0.0.0', '10.1.2.3', '172.16.0.1', '172.31.255.255', '192.168.1.1', '169.254.169.254',
    '100.64.0.1', '224.0.0.1', '255.255.255.255', '::', '::1', '::ffff:127.0.0.1', '::ffff:8.8.8.8', 'fe80::1', 'fc00::1',
    'fd12::1', 'ff02::1', '64:ff9b::7f00:1', '2002:7f00:1::', '2001:db8::1', 'localhost', '',
  ])('refuses %s', (address) => expect(isPublicAddress(address)).toBe(false));

  it.each(['8.8.8.8', '1.1.1.1', '172.32.0.1', '2606:4700:4700::1111', '2a00:1450:4001:80b::200e'])('allows %s', (address) =>
    expect(isPublicAddress(address)).toBe(true)
  );
});

describe('web proxy', () => {
  let site: http.Server;
  let guarded: http.Server;
  let open: http.Server;
  let siteRequests = 0;

  beforeAll(async () => {
    site = await listen((req, res) => {
      siteRequests += 1;
      switch (req.url) {
        case '/redirect':
          res.writeHead(302, { Location: '/final?a=1' }).end();
          break;
        case '/loop':
          res.writeHead(302, { Location: '/loop' }).end();
          break;
        case '/to-private':
          res.writeHead(302, { Location: 'http://10.0.0.1/secret' }).end();
          break;
        case '/to-file':
          res.writeHead(302, { Location: 'file:///etc/passwd' }).end();
          break;
        case '/bomb':
          res.writeHead(200, { 'Content-Type': 'text/html', 'Content-Encoding': 'gzip' }).end(zlib.gzipSync(Buffer.alloc(200_000)));
          break;
        case '/slow':
          break;
        default:
          res.writeHead(200, { 'Content-Type': 'text/html', 'X-Frame-Options': 'DENY' }).end('<html><head></head><body>hi</body></html>');
      }
    });
    guarded = await listen(createProxyHandler());
    // Only for tests: treat this machine, and nothing else private, as public.
    open = await listen(
      createProxyHandler({
        isAllowedAddress: (address) => address === '127.0.0.1' || DEFAULT_POLICY.isAllowedAddress(address),
        maxBytes: 100_000,
        timeoutMs: 2_000,
      })
    );
  });
  afterAll(() => {
    for (const server of [site, guarded, open]) {
      server.closeAllConnections();
      server.close();
    }
  });

  const get = (proxy: http.Server, url: string): Promise<Response> => fetch(`${origin(proxy)}/?url=${encodeURIComponent(url)}`);

  it('refuses local targets however they are written, without contacting them', async () => {
    const port = (site.address() as AddressInfo).port;
    const before = siteRequests;
    for (const host of ['127.0.0.1', 'localhost', '127.1', '0x7f000001', '2130706433', '[::1]', '[::ffff:127.0.0.1]', '0.0.0.0']) {
      expect((await get(guarded, `http://${host}:${port}/`)).status, host).toBe(403);
    }
    expect(siteRequests).toBe(before);
  });

  it('checks every redirect', async () => {
    expect((await get(open, `${origin(site)}/to-private`)).status).toBe(403);
    expect((await get(open, `${origin(site)}/to-file`)).status).toBe(400);
    expect((await get(open, `${origin(site)}/loop`)).status).toBe(502);
  });

  it('serves pages in an opaque-origin sandbox with the final URL as base', async () => {
    const response = await get(open, `${origin(site)}/redirect`);
    const html = await response.text();
    expect(response.status).toBe(200);
    expect(html).toContain(`<base href="${origin(site)}/final?a=1">`);
    expect(html).toContain('WEBOS_NAVIGATE');
    const policy = response.headers.get('content-security-policy') ?? '';
    expect(policy).toMatch(/^sandbox /);
    expect(policy).not.toContain('allow-same-origin');
    expect(response.headers.get('access-control-allow-origin')).toBeNull();
    expect(response.headers.get('x-frame-options')).toBeNull();
  });

  it('limits decoded size and time', async () => {
    expect((await get(open, `${origin(site)}/bomb`)).status).toBe(502);
    expect((await get(open, `${origin(site)}/slow`)).status).toBe(504);
  });

  it('gives distant servers more than the 250 ms Node allows per address by default', async () => {
    const get = vi.spyOn(http, 'get');
    await fetchPublicPage(new URL(origin(site)), { ...DEFAULT_POLICY, isAllowedAddress: () => true });
    expect(get.mock.calls[0][1]).toMatchObject({ autoSelectFamilyAttemptTimeout: 3_000 });
    get.mockRestore();
  });

  it('tells the Browser app why a page failed', async () => {
    const html = await (await get(open, `${origin(site)}/slow`)).text();
    expect(html).toContain("type: 'WEBOS_ERROR'");
    expect(html).toContain('The website took too long to answer.');
  });

  it('rejects bad input and other methods', async () => {
    expect((await get(open, 'not a url')).status).toBe(400);
    expect((await get(open, 'ftp://example.com/')).status).toBe(400);
    expect((await fetch(origin(open), { method: 'POST' })).status).toBe(405);
  });

  it('answers the availability probe', async () => {
    const response = await fetch(`${origin(open)}/?probe=1`);
    expect(response.status).toBe(204);
    expect(response.headers.get('x-webos-proxy')).toBe('1');
  });

  it('escapes the base URL it inserts', () => {
    expect(injectNavigation('<HEAD lang="x"><title>', new URL("https://e.com/?a='&b"))).toMatch(/^<HEAD lang="x"><base href="https:\/\/e\.com\/\?a=%27&amp;b">/);
  });

  it('lets scripts that need storage, cookies or history run in the sandbox', () => {
    const script = /<script>([\s\S]*?)<\/script>/.exec(injectNavigation('', new URL('https://e.com/')))![1];
    const denied = () => { throw new Error('SecurityError'); };
    class History { pushState() { denied(); } replaceState() { denied(); } }
    const page: Record<string, unknown> = {
      document: { addEventListener: () => undefined, baseURI: 'https://e.com/', title: 'T' },
      History, history: new History(), addEventListener: () => undefined, URL,
      parent: { postMessage: vi.fn() },
    };
    for (const name of ['localStorage', 'sessionStorage']) Object.defineProperty(page, name, { get: denied, configurable: true });
    page.window = page;
    vm.runInNewContext(script, page);
    const result = vm.runInNewContext(
      `localStorage.setItem('a', 1); document.cookie = 'k=v; path=/'; document.cookie = 'z=1'; history.pushState({}, '', '/x');
       window.open('/next'); [localStorage.getItem('a'), localStorage.getItem('b'), localStorage.length, document.cookie].join('|')`,
      page
    );
    expect(result).toBe('1||1|k=v; z=1');
    expect((page.parent as { postMessage: unknown }).postMessage).toHaveBeenCalledWith({ type: 'WEBOS_NAVIGATE', url: 'https://e.com/next' }, '*');
  });
});
