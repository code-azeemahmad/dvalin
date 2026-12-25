import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { DEFAULT_POLICY, FetchedPage, FetchPolicy, ProxyError, fetchPublicPage, parseTarget } from './fetchPublicPage';

const PROXY_PATH = '/api/proxy';

/**
 * Proxied pages are served from this app's own origin. The sandbox directive gives them an opaque
 * origin even when opened outside the Browser app, so they can never read WebOS storage.
 */
const PAGE_HEADERS = {
  'Content-Security-Policy': 'sandbox allow-scripts allow-forms allow-popups allow-modals allow-downloads',
  'Cross-Origin-Embedder-Policy': 'credentialless',
  'Cross-Origin-Resource-Policy': 'cross-origin',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Cache-Control': 'no-store',
};

/**
 * Links and searches are reported to the Browser app, which then loads the new page.
 * The sandbox refuses storage, cookies and history. Many pages stop with an error when that happens,
 * so they get stand-ins that last until the page is closed and are visible to that page only.
 */
const NAVIGATION_SCRIPT = `<script>
(function () {
  function createStorage() {
    var items = new Map();
    return {
      getItem: function (key) { return items.has(String(key)) ? items.get(String(key)) : null; },
      setItem: function (key, value) { items.set(String(key), String(value)); },
      removeItem: function (key) { items.delete(String(key)); },
      clear: function () { items.clear(); },
      key: function (index) { return Array.from(items.keys())[index] || null; },
      get length() { return items.size; }
    };
  }
  ['localStorage', 'sessionStorage'].forEach(function (name) {
    Object.defineProperty(window, name, { value: createStorage(), configurable: true });
  });
  var cookies = new Map();
  Object.defineProperty(document, 'cookie', {
    configurable: true,
    get: function () { return Array.from(cookies, function (pair) { return pair.join('='); }).join('; '); },
    set: function (text) {
      var pair = String(text).split(';')[0];
      var split = pair.indexOf('=');
      if (split > 0) cookies.set(pair.slice(0, split).trim(), pair.slice(split + 1).trim());
    }
  });
  ['pushState', 'replaceState'].forEach(function (name) {
    var original = History.prototype[name];
    History.prototype[name] = function (state, title) {
      try { original.apply(this, arguments); } catch (error) { try { original.call(this, state, title); } catch (ignored) { /* the page goes on without it */ } }
    };
  });
  window.open = function (url) {
    if (url) go(new URL(url, document.baseURI).href);
    return null;
  };
  function go(url) { window.parent.postMessage({ type: 'WEBOS_NAVIGATE', url: url }, '*'); }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || !/^https?:$/.test(a.protocol)) return;
    if (a.getAttribute('href').charAt(0) === '#') return;
    e.preventDefault();
    go(a.href);
  }, true);
  document.addEventListener('submit', function (e) {
    var form = e.target;
    if ((form.method || 'get').toLowerCase() !== 'get') return;
    e.preventDefault();
    var url = new URL(form.action, document.baseURI);
    url.search = new URLSearchParams(new FormData(form, e.submitter)).toString();
    go(url.href);
  }, true);
})();
</script>`;

function escapeHtml(text: string): string {
  const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return text.replace(/[&<>"']/g, (character) => entities[character]);
}

function decodeHtml({ body, contentType }: FetchedPage): string {
  const charset = /charset=["']?([\w-]+)/i.exec(contentType)?.[1] ?? 'utf-8';
  try {
    return new TextDecoder(charset).decode(body);
  } catch {
    // Unknown charset label
    return new TextDecoder().decode(body);
  }
}

export function injectNavigation(html: string, url: URL): string {
  const injected = `<base href="${escapeHtml(url.href)}">${NAVIGATION_SCRIPT}`;
  const head = /<head(\s[^>]*)?>/i.exec(html) ?? /<html(\s[^>]*)?>/i.exec(html) ?? /<!doctype[^>]*>/i.exec(html);
  if (!head) return injected + html;
  const end = head.index + head[0].length;
  return html.slice(0, end) + injected + html.slice(end);
}

function send(res: ServerResponse, statusCode: number, contentType: string, body: string | Buffer): void {
  res.writeHead(statusCode, { ...PAGE_HEADERS, 'Content-Type': contentType });
  res.end(body);
}

function sendError(res: ServerResponse, error: unknown): void {
  const statusCode = error instanceof ProxyError ? error.statusCode : 502;
  const message = error instanceof ProxyError ? error.message : 'The website could not be reached.';
  send(
    res,
    statusCode,
    'text/html; charset=utf-8',
    // The Browser app replaces this page with its own message; the text is for anyone who opens it directly
    `<!doctype html><title>Page not available</title><body style="font-family:monospace;background:#041019;color:#d3f1f7;padding:2rem"><h2>This page cannot be shown</h2><p>${escapeHtml(message)}</p>
<script>window.parent.postMessage({ type: 'WEBOS_ERROR', message: ${JSON.stringify(message).replace(/</g, '\\u003c')} }, '*');</script>`
  );
}

export function createProxyHandler(policy: FetchPolicy = DEFAULT_POLICY) {
  return async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    try {
      if (req.method !== 'GET') throw new ProxyError(405, 'Only GET requests are supported.');
      const { searchParams } = new URL(req.url ?? '/', 'http://localhost');
      if (searchParams.has('probe')) {
        // Lets the Browser app find out whether this host has a proxy at all.
        res.writeHead(204, { 'X-WebOS-Proxy': '1' });
        res.end();
        return;
      }
      const page = await fetchPublicPage(parseTarget(searchParams.get('url') ?? ''), policy);
      if (/^\s*(text\/html|application\/xhtml\+xml)/i.test(page.contentType)) {
        send(res, page.statusCode, 'text/html; charset=utf-8', injectNavigation(decodeHtml(page), page.url));
      } else {
        send(res, page.statusCode, page.contentType, page.body);
      }
    } catch (error: unknown) {
      sendError(res, error);
    }
  };
}

/** Adds the Browser app's proxy to the dev and preview servers. Static hosting has none. */
export function webProxyPlugin(): Plugin {
  const handler = createProxyHandler();
  return {
    name: 'webos-web-proxy',
    configureServer: (server) => void server.middlewares.use(PROXY_PATH, handler),
    configurePreviewServer: (server) => void server.middlewares.use(PROXY_PATH, handler),
  };
}
