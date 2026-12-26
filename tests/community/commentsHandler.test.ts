// @vitest-environment node
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { VisitorComment } from '@/features/community/types';
import { WRITES_PER_HOUR } from '../../server/community/commentStore';
import { createCommentsHandler, getNetwork, RequestHandler } from '../../server/community/commentsHandler';
import { toNodeHandler } from '../../server/community/communityPlugin';
import { handleComments } from '../../server/community/handleComments';
import { validateDraft } from '../../server/community/validateDraft';
import { createMemoryCommentStore } from './memoryCommentStore';

const HOST = 'dvalin.example';
const HELLO = { name: 'Ada', message: 'Hello' };

let store: ReturnType<typeof createMemoryCommentStore>;
let handle: RequestHandler;
beforeEach(() => {
  store = createMemoryCommentStore();
  handle = createCommentsHandler({ store, hashKey: 'key' });
});

/** A browser: keeps its cookie between requests. */
function openBrowser(address = '203.0.113.1') {
  let cookie = '';
  return async (method: string, body?: unknown, headers: Record<string, string> = {}) => {
    const response = await handle(
      new Request(`https://${HOST}/api/comments`, {
        method,
        headers: { host: HOST, origin: `https://${HOST}`, 'x-real-ip': address, 'content-type': 'application/json', cookie, ...headers },
        body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
      })
    );
    cookie = response.headers.get('set-cookie')?.split(';')[0] ?? cookie;
    const answer = (await response.json()) as { success: boolean; data: { comments?: VisitorComment[]; comment?: VisitorComment } | null; error: string | null };
    return { status: response.status, headers: response.headers, ...answer };
  };
}

describe('guestbook requests', () => {
  it('shows a comment to everyone but marks it as mine only for its writer', async () => {
    const [ada, bob] = [openBrowser(), openBrowser()];
    expect((await ada('PUT', HELLO)).data?.comment).toMatchObject({ ...HELLO, isMine: true });
    expect((await ada('GET')).data?.comments).toMatchObject([{ ...HELLO, isMine: true }]);
    expect((await bob('GET')).data?.comments).toMatchObject([{ ...HELLO, isMine: false }]);
  });

  it('keeps one comment per browser: posting again changes it', async () => {
    const ada = openBrowser();
    const first = await ada('PUT', HELLO);
    const second = await ada('PUT', { ...HELLO, message: 'Changed' });
    expect(second.data?.comment).toMatchObject({ id: first.data?.comment?.id, message: 'Changed' });
    expect((await ada('GET')).data?.comments).toHaveLength(1);
  });

  it('lets nobody change or delete the comment of someone else', async () => {
    const [ada, bob] = [openBrowser(), openBrowser()];
    await ada('PUT', HELLO);
    await bob('DELETE');
    await bob('PUT', { name: 'Bob', message: 'Mine' });
    expect((await ada('GET')).data?.comments?.map(({ message }) => message).sort()).toEqual(['Hello', 'Mine']);
    await ada('DELETE');
    expect((await bob('GET')).data?.comments).toMatchObject([{ name: 'Bob' }]);
  });

  it('never sends the owner token or its hash in the answer', async () => {
    const answer = await openBrowser()('PUT', HELLO);
    expect(Object.keys(answer.data!.comment!).sort()).toEqual(['createdAt', 'id', 'isMine', 'message', 'name', 'updatedAt']);
    expect(answer.headers.get('set-cookie')).toMatch(/HttpOnly; SameSite=Strict; Secure$/);
    expect(answer.headers.get('cache-control')).toBe('no-store');
  });

  it('replaces a made-up token', async () => {
    const answer = await openBrowser()('GET', undefined, { cookie: 'community_owner=guess' });
    expect(answer.headers.get('set-cookie')).toMatch(/^community_owner=[\w-]{43};/);
  });

  it('gives out no new cookie when opened through a link on another site', async () => {
    const answer = await openBrowser()('GET', undefined, { 'sec-fetch-site': 'cross-site' });
    expect(answer.status).toBe(200);
    expect(answer.headers.get('set-cookie')).toBeNull();
  });

  it.each([
    ['203.0.113.1', '203.0.113.1'],
    ['2001:db8:1:2:3:4:5:6', '2001:db8:1:2'],
    ['2001:0DB8:1:2::9', '2001:db8:1:2'],
    ['2001:db8::9', '2001:db8:0:0'],
    ['::1', '0:0:0:0'],
    ['::ffff:203.0.113.1', '::ffff:203.0.113.1'],
    ['unknown', 'unknown'],
  ])('counts %s as %s', (address, network) => expect(getNetwork(address)).toBe(network));

  it.each([['https://evil.example'], ['null'], ['']])('refuses writes from the origin "%s"', async (origin) => {
    const ada = openBrowser();
    expect((await ada('PUT', HELLO, { origin })).status).toBe(403);
    expect((await ada('DELETE', undefined, { origin })).status).toBe(403);
    expect((await ada('GET')).data?.comments).toEqual([]);
  });

  it('refuses unreadable, oversized and unsupported requests', async () => {
    const ada = openBrowser();
    expect((await ada('PUT', '{')).status).toBe(400);
    expect((await ada('PUT', HELLO, { 'content-type': 'text/plain' })).status).toBe(415);
    expect((await ada('PUT', { ...HELLO, extra: 'x'.repeat(20_000) })).status).toBe(413);
    expect((await ada('POST', HELLO)).status).toBe(405);
  });

  it('limits writes per address, but always allows deleting', async () => {
    for (let count = 0; count < WRITES_PER_HOUR; count += 1) expect((await openBrowser()('PUT', HELLO)).status).toBe(200);
    const late = openBrowser();
    expect((await late('PUT', HELLO)).status).toBe(429);
    expect((await late('DELETE')).status).toBe(200);
    expect((await openBrowser('198.51.100.7')('PUT', HELLO)).status).toBe(200);
  });

  it('does not let a hidden comment come back', async () => {
    const ada = openBrowser();
    store.hide((await ada('PUT', HELLO)).data!.comment!.id);
    await ada('DELETE');
    expect((await ada('PUT', HELLO)).status).toBe(403);
    expect((await ada('GET')).data?.comments).toEqual([]);
  });

  it('hides the reason of a database failure from visitors', async () => {
    const logError = vi.fn();
    const failure = new Error('password authentication failed for user "owner"');
    handle = createCommentsHandler({ store: { ...store, list: () => Promise.reject(failure) }, hashKey: 'key', logError });
    const answer = await openBrowser()('GET');
    expect(answer).toMatchObject({ status: 500, success: false, data: null });
    expect(answer.error).not.toContain('password');
    expect(logError).toHaveBeenCalledWith(failure);
  });

  it('says so when the site has no database', async () => {
    vi.stubEnv('DATABASE_URL', '');
    expect((await handleComments(new Request(`https://${HOST}/api/comments`))).status).toBe(503);
    vi.unstubAllEnvs();
  });

  it('works through a Node server, which reports the address itself', async () => {
    const seen: (string | null)[] = [];
    const server = http.createServer(toNodeHandler((request) => {
      seen.push(request.headers.get('x-real-ip'));
      return handle(request);
    }));
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const response = await fetch(origin, { method: 'PUT', headers: { origin, 'content-type': 'application/json', 'x-real-ip': '1.2.3.4' }, body: JSON.stringify(HELLO) });
    expect(response.status).toBe(200);
    expect(response.headers.get('set-cookie')).not.toContain('Secure');
    expect(seen).toEqual(['127.0.0.1']);
    await new Promise((resolve) => server.close(resolve));
  });
});

describe('comment text', () => {
  it('keeps line breaks and emoji, and removes what cannot be seen', () => {
    expect(validateDraft({ name: '  Ada \n Lovelace ', message: 'Hi\u0000\u202E 👩‍🚀\r\n\r\n\r\n\r\nBye  ' })).toEqual({ name: 'Ada Lovelace', message: 'Hi 👩‍🚀\n\nBye' });
  });
  it('stores HTML as the plain text it is', () => {
    expect(validateDraft({ name: 'A', message: '<img src=x onerror=alert(1)>' }).message).toBe('<img src=x onerror=alert(1)>');
  });
  it.each([
    [null], [{}], [{ name: 'A', message: 5 }], [{ name: ' ', message: 'x' }], [{ name: 'A', message: '\u200B\u200D' }], [{ name: '\u3164', message: 'x' }], [{ name: 'A', message: '\u2800' }],
    [{ name: 'x'.repeat(41), message: 'x' }], [{ name: 'A', message: 'x'.repeat(501) }],
  ])('refuses %j', (body) => expect(() => validateDraft(body)).toThrow());
  it('counts an emoji as one character', () => {
    expect(validateDraft({ name: 'A', message: '🔥'.repeat(500) }).message).toHaveLength(1000);
  });
});
