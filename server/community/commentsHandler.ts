import { createHash, createHmac, randomBytes } from 'node:crypto';
import { isIPv6 } from 'node:net';
import type { CommentStore } from './commentStore.js';
import { RequestError, validateDraft } from './validateDraft.js';

const COOKIE_NAME = 'community_owner';
const COOKIE_SECONDS = 365 * 24 * 60 * 60;
const TOKEN = /^[\w-]{43}$/;
/** Room for the longest name and message with every character escaped */
const MAX_BODY_BYTES = 10_000;

export interface CommentsHandlerOptions {
  store: CommentStore;
  /** Keeps stored address hashes from being turned back into addresses. */
  hashKey: string;
  logError?: (error: unknown) => void;
}

export type RequestHandler = (request: Request) => Promise<Response>;

interface Owner {
  hash: string;
  cookie: string;
}

const isLocalHost = (host: string): boolean => /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);

/** One IPv6 connection owns a whole /64 network, so its addresses count as one. */
export function getNetwork(address: string): string {
  if (!isIPv6(address) || address.toLowerCase().startsWith('::ffff:')) return address;
  const [head, tail] = address.toLowerCase().split('::');
  const start = head ? head.split(':') : [];
  const end = tail ? tail.split(':') : [];
  const zeros = tail === undefined ? [] : Array<string>(Math.max(0, 8 - start.length - end.length)).fill('0');
  return [...start, ...zeros, ...end].slice(0, 4).map((part) => part.replace(/^0+(?=.)/, '')).join(':');
}

/**
 * Following a link from another site leaves the cookie out. A new one set then would replace
 * the visitor's own, and with it their right to edit their comment.
 */
const isOpenedElsewhere = (request: Request): boolean => (request.headers.get('sec-fetch-site') ?? 'same-origin') !== 'same-origin';

/** Whoever holds the token owns the comment, so only its hash is stored. */
function identifyOwner(request: Request): Owner {
  const cookies = (request.headers.get('cookie') ?? '').split(';').map((pair) => pair.trim());
  const sent = cookies.find((pair) => pair.startsWith(`${COOKIE_NAME}=`))?.slice(COOKIE_NAME.length + 1) ?? '';
  const token = TOKEN.test(sent) ? sent : randomBytes(32).toString('base64url');
  // Safari refuses Secure cookies on http://localhost
  const secure = isLocalHost(request.headers.get('host') ?? '') ? '' : '; Secure';
  return {
    hash: createHash('sha256').update(token).digest('hex'),
    cookie: `${COOKIE_NAME}=${token}; Path=/api/comments; Max-Age=${COOKIE_SECONDS}; HttpOnly; SameSite=Strict${secure}`,
  };
}

function refuseOtherSites(request: Request): void {
  const origin = request.headers.get('origin') ?? '';
  const host = request.headers.get('host');
  if (!host || !URL.canParse(origin) || new URL(origin).host !== host) throw new RequestError(403, 'Comments can only be posted from this site.');
}

async function readJson(request: Request): Promise<unknown> {
  if (!/^application\/json\b/i.test(request.headers.get('content-type') ?? '')) throw new RequestError(415, 'The comment could not be read.');
  const chunks: Uint8Array[] = [];
  let size = 0;
  if (request.body) {
    const reader = request.body.getReader();
    for (let part = await reader.read(); !part.done; part = await reader.read()) {
      size += part.value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new RequestError(413, 'The comment is too long.');
      }
      chunks.push(part.value);
    }
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new RequestError(400, 'The comment could not be read.');
  }
}

function answer(statusCode: number, body: { data: unknown } | { error: string }, cookie?: string): Response {
  const headers = new Headers({ 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  if (cookie) headers.set('Set-Cookie', cookie);
  return Response.json({ success: statusCode < 400, data: null, error: null, ...body }, { status: statusCode, headers });
}

/**
 * One comment per browser, without sign-in. The address comes from `x-real-ip`, which the host must
 * set itself: Vercel does, and the Vite plugin does for local runs.
 */
export function createCommentsHandler({ store, hashKey, logError = console.error }: CommentsHandlerOptions): RequestHandler {
  const hashAddress = (request: Request): string =>
    createHmac('sha256', hashKey).update(getNetwork(request.headers.get('x-real-ip') ?? 'unknown')).digest('hex');

  const save = async (request: Request, owner: Owner): Promise<Response> => {
    const draft = validateDraft(await readJson(request));
    if (!(await store.allowWrite(hashAddress(request)))) throw new RequestError(429, 'That was a lot of comments. Please try again in an hour.');
    const comment = await store.save(owner.hash, draft);
    if (!comment) throw new RequestError(403, 'Your comment was removed by the owner of this site.');
    return answer(200, { data: { comment } }, owner.cookie);
  };

  return async (request) => {
    try {
      const owner = identifyOwner(request);
      if (request.method === 'GET') {
        return answer(200, { data: { comments: await store.list(owner.hash) } }, isOpenedElsewhere(request) ? undefined : owner.cookie);
      }
      if (request.method !== 'PUT' && request.method !== 'DELETE') throw new RequestError(405, 'This is not supported.');
      refuseOtherSites(request);
      if (request.method === 'PUT') return await save(request, owner);
      await store.remove(owner.hash);
      return answer(200, { data: {} });
    } catch (error: unknown) {
      if (error instanceof RequestError) return answer(error.statusCode, { error: error.message });
      logError(error);
      return answer(500, { error: 'The guestbook is not available right now.' });
    }
  };
}
