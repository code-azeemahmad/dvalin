import type { IncomingMessage, ServerResponse } from 'node:http';
import { Readable } from 'node:stream';
import type { Plugin } from 'vite';
import type { RequestHandler } from './commentsHandler.js';
import { handleComments } from './handleComments.js';

const COMMENTS_PATH = '/api/comments';

function toRequest(req: IncomingMessage): Request {
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) {
    if (value !== undefined) headers.set(name, Array.isArray(value) ? value.join(', ') : value);
  }
  headers.set('x-real-ip', req.socket.remoteAddress ?? 'unknown');
  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
  return new Request(`http://${headers.get('host') ?? 'localhost'}${COMMENTS_PATH}`, {
    method: req.method,
    headers,
    ...(hasBody && { body: Readable.toWeb(req) as ReadableStream, duplex: 'half' }),
  } as RequestInit);
}

/** Lets Node's own server use the handler written for Vercel. */
export function toNodeHandler(handle: RequestHandler) {
  return async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    try {
      const response = await handle(toRequest(req));
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(await response.text());
    } catch {
      // Some methods, such as TRACE, cannot even be made into a request
      if (!res.headersSent) res.writeHead(400);
      res.end();
    }
  };
}

/** Serves the guestbook from the dev and preview servers. On Vercel, api/comments.ts does. */
export function communityPlugin(): Plugin {
  const handler = toNodeHandler(handleComments);
  return {
    name: 'webos-community',
    configureServer: (server) => void server.middlewares.use(COMMENTS_PATH, handler),
    configurePreviewServer: (server) => void server.middlewares.use(COMMENTS_PATH, handler),
  };
}
