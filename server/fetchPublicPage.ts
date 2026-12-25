import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import { isIP, LookupFunction } from 'node:net';
import type { Readable } from 'node:stream';
import zlib from 'node:zlib';
import { isPublicAddress } from './addressPolicy';

const MAX_REDIRECTS = 5;
const MAX_BYTES = 10 * 1024 * 1024;
const TIMEOUT_MS = 15_000;
/** Node allows 250 ms per address, too short for a server on another continent. */
const CONNECT_ATTEMPT_MS = 3_000;

const REQUEST_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.5',
  'Accept-Encoding': 'gzip, deflate, br',
};

export class ProxyError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string
  ) {
    super(message);
    this.name = 'ProxyError';
  }
}

export interface FetchedPage {
  statusCode: number;
  contentType: string;
  url: URL;
  body: Buffer;
}

export interface FetchPolicy {
  isAllowedAddress: (address: string) => boolean;
  maxBytes: number;
  timeoutMs: number;
}

export const DEFAULT_POLICY: FetchPolicy = {
  isAllowedAddress: isPublicAddress,
  maxBytes: MAX_BYTES,
  timeoutMs: TIMEOUT_MS,
};

const forbidden = (): ProxyError => new ProxyError(403, 'Access to private or local network resources is forbidden.');

export function parseTarget(raw: string, base?: URL): URL {
  let url: URL;
  try {
    url = new URL(raw, base);
  } catch {
    throw new ProxyError(400, 'Invalid URL.');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new ProxyError(400, 'Only http and https addresses are supported.');
  }
  return url;
}

/** Checks the very addresses the socket will use, so a DNS answer cannot change between check and use. */
function createLookup(policy: FetchPolicy): LookupFunction {
  return (hostname, options, callback) => {
    dns.lookup(hostname, { ...options, all: true }, (error, addresses) => {
      if (error) {
        callback(error, '', 0);
        return;
      }
      if (addresses.length === 0 || !addresses.every(({ address }) => policy.isAllowedAddress(address))) {
        callback(forbidden(), '', 0);
        return;
      }
      if (options.all) callback(null, addresses);
      else callback(null, addresses[0].address, addresses[0].family);
    });
  };
}

function request(url: URL, policy: FetchPolicy, signal: AbortSignal): Promise<http.IncomingMessage> {
  const literal = url.hostname.replace(/^\[|\]$/g, '');
  // Node does not call lookup for literal addresses.
  if (isIP(literal) && !policy.isAllowedAddress(literal)) return Promise.reject(forbidden());

  const client = url.protocol === 'https:' ? https : http;
  // autoSelectFamilyAttemptTimeout is passed on to the socket
  const options: https.RequestOptions & { autoSelectFamilyAttemptTimeout: number } = {
    headers: REQUEST_HEADERS,
    lookup: createLookup(policy),
    signal,
    agent: false,
    autoSelectFamilyAttemptTimeout: CONNECT_ATTEMPT_MS,
  };
  return new Promise((resolve, reject) => {
    client.get(url, options, resolve).on('error', reject);
  });
}

function decode(response: http.IncomingMessage): Readable {
  const decoders: Record<string, (() => NodeJS.ReadWriteStream) | undefined> = {
    gzip: zlib.createGunzip,
    'x-gzip': zlib.createGunzip,
    deflate: zlib.createInflate,
    br: zlib.createBrotliDecompress,
  };
  const decoder = decoders[(response.headers['content-encoding'] ?? '').toLowerCase()]?.();
  if (!decoder) return response;
  response.on('error', (error) => (decoder as unknown as Readable).destroy(error));
  return response.pipe(decoder) as unknown as Readable;
}

/** The limit applies to the decoded size, so a small compressed file cannot expand without bound. */
async function readBody(response: http.IncomingMessage, maxBytes: number): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let size = 0;
  try {
    for await (const chunk of decode(response)) {
      size += (chunk as Buffer).length;
      if (size > maxBytes) throw new ProxyError(502, 'The page is too large to show.');
      chunks.push(chunk as Buffer);
    }
  } finally {
    response.destroy();
  }
  return Buffer.concat(chunks);
}

/** Downloads a page from the public internet, checking every redirect like the first request. */
export async function fetchPublicPage(target: URL, policy: FetchPolicy = DEFAULT_POLICY): Promise<FetchedPage> {
  const signal = AbortSignal.timeout(policy.timeoutMs);
  let url = target;
  try {
    for (let redirects = 0; redirects <= MAX_REDIRECTS; redirects += 1) {
      const response = await request(url, policy, signal);
      const statusCode = response.statusCode ?? 502;
      const location = response.headers.location;
      if (statusCode >= 300 && statusCode < 400 && location) {
        response.destroy();
        url = parseTarget(location, url);
        continue;
      }
      return {
        statusCode,
        contentType: response.headers['content-type'] ?? 'text/html; charset=utf-8',
        url,
        body: await readBody(response, policy.maxBytes),
      };
    }
  } catch (error: unknown) {
    if (signal.aborted) throw new ProxyError(504, 'The website took too long to answer.');
    throw error;
  }
  throw new ProxyError(502, 'The website redirected too many times.');
}
