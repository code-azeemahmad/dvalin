import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CommunityApp } from '@/components/applications/CommunityApp';
import { drawVisitor, PORTRAITS } from '@/features/community/portraits';
import { SEED_COMMENTS } from '@/features/community/seedComments';
import { createCommentsHandler } from '../../server/community/commentsHandler';
import { createMemoryCommentStore } from './memoryCommentStore';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// Whole visits, with many clicks each: slow when all test files run at once
vi.setConfig({ testTimeout: 20_000 });

const HOST = 'dvalin.example';
let container: HTMLDivElement;
let root: Root;
let handle: ReturnType<typeof createCommentsHandler>;
let isOffline: boolean;
let cookie: string;

/** The app talks to the real request handler; only the network and the database are replaced. */
const serve = async (path: string, init: RequestInit): Promise<Response> => {
  if (isOffline) throw new TypeError('Failed to fetch');
  const headers = { host: HOST, origin: `https://${HOST}`, cookie, ...(init.headers as Record<string, string>) };
  const response = await handle(new Request(`https://${HOST}${path}`, { method: init.method, body: init.body, headers }));
  cookie = response.headers.get('set-cookie')?.split(';')[0] ?? cookie;
  return response;
};

const button = (label: string): HTMLButtonElement | undefined =>
  Array.from(container.querySelectorAll('button')).find((el) => (el.getAttribute('aria-label') ?? el.textContent) === label);
const field = (label: string) => container.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[aria-label="${label}"]`)!;
const names = (): (string | null)[] => Array.from(container.querySelectorAll('li h3'), (el) => el.textContent);
const click = (label: string): Promise<void> => act(async () => {
  button(label)!.click();
  await new Promise((resolve) => setTimeout(resolve, 20));
});
const type = (label: string, text: string): void => {
  const el = field(label);
  const prototype = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  act(() => {
    Object.getOwnPropertyDescriptor(prototype, 'value')!.set!.call(el, text);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
};
const open = async (): Promise<void> => {
  root = createRoot(container);
  await act(async () => root.render(<CommunityApp />));
  for (let tries = 0; tries < 100 && container.textContent?.includes('Loading Guestbook'); tries += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
  }
  expect(container.textContent).not.toContain('Loading Guestbook');
};
const close = (): void => act(() => root.unmount());
const post = async (name: string, message: string): Promise<void> => {
  await click('Post your own message');
  type('Your name', name);
  type('Your message', message);
  await click('Post Message');
};

beforeEach(async () => {
  isOffline = false;
  cookie = '';
  handle = createCommentsHandler({ store: createMemoryCommentStore(), hashKey: 'key' });
  vi.stubGlobal('fetch', vi.fn(serve));
  container = document.createElement('div');
  document.body.appendChild(container);
});
afterEach(() => {
  close();
  container.remove();
  vi.unstubAllGlobals();
});

describe('Community', () => {
  it('shows the message of the creator and the first comments with their source', async () => {
    await open();
    expect(container.querySelector('article')?.textContent).toContain('Azeem Ahmad');
    expect(names()).toEqual(SEED_COMMENTS.map(({ name }) => name));
    expect(container.querySelector('li')?.textContent).toContain('Genshin Impact');
  });

  it('keeps a posted comment for the next visit and for other visitors', async () => {
    await open();
    await post('Ada', 'Hello <b>world</b>');
    expect(container.textContent).toContain('Message posted!');
    expect(names()[0]).toBe('Ada');
    expect(container.querySelector('li')?.textContent).toContain('Hello <b>world</b>');
    close();
    await open();
    expect(names()[0]).toBe('Ada');
    expect(button('Edit your comment')).toBeDefined();
    close();
    cookie = ''; // Another browser
    await open();
    expect(names()[0]).toBe('Ada');
    expect(button('Post your own message')).toBeDefined();
  });

  it('changes and deletes the own comment, after asking', async () => {
    await open();
    await post('Ada', 'First');
    await click('Edit your comment');
    expect(field('Your message').value).toBe('First');
    type('Your message', 'Second');
    await click('Save Message');
    expect(names().filter((name) => name === 'Ada')).toHaveLength(1);
    expect(container.textContent).toContain('Second');
    await click('Edit your comment');
    await click('Delete');
    expect(names()).toEqual([]);
    await click('Really delete it?');
    expect(names()).not.toContain('Ada');
    expect(button('Post your own message')).toBeDefined();
  });

  it('keeps the draft and says so when posting fails', async () => {
    await open();
    isOffline = true;
    await post('Ada', 'Precious words');
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('could not be posted');
    expect(field('Your message').value).toBe('Precious words');
    await click('Back');
    expect(names()).not.toContain('Ada');
    isOffline = false;
    await click('Post your own message');
    expect(field('Your message').value).toBe('Precious words');
    await click('Post Message');
    expect(names()[0]).toBe('Ada');
  });

  it('still shows the first comments without a connection, and can try again', async () => {
    isOffline = true;
    await open();
    expect(names()).toHaveLength(SEED_COMMENTS.length);
    expect(button('Post your own message')?.disabled).toBe(true);
    isOffline = false;
    await click('Try again');
    expect(button('Post your own message')?.disabled).toBe(false);
  });

  it('is not fooled by a host that answers with a web page', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('<!doctype html>', { status: 200 })));
    await open();
    expect(container.querySelector('[role="alert"]')).not.toBeNull();
  });

  it('searches names, sources and messages', async () => {
    await open();
    type('Search comments', 'WITCHER');
    expect(names()).toEqual(['Geralt']);
    type('Search comments', 'nobody wrote this');
    expect(container.textContent).toContain('No comment contains');
  });

  it('adds an emoji and refuses texts that are too long', async () => {
    await open();
    await click('Post your own message');
    type('Your name', 'Ada');
    type('Your message', 'Hi');
    await click('Add Emoji');
    await click('Add 🔥');
    expect(field('Your message').value).toBe('Hi🔥');
    expect(button('Post Message')?.disabled).toBe(false);
    type('Your message', 'x'.repeat(501));
    expect(container.textContent).toContain('1 character too many');
    expect(button('Post Message')?.disabled).toBe(true);
  });
});

describe('portraits', () => {
  it.each(Object.entries(PORTRAITS))('%s is square and uses only its own colours', (_, { rows, colors }) => {
    expect(rows).toHaveLength(16);
    for (const row of rows) {
      expect(row).toHaveLength(16);
      for (const pixel of row) expect(pixel === '.' || pixel in colors).toBe(true);
    }
  });
  it('draws the same visitor for the same comment, and differs between comments', () => {
    expect(drawVisitor('a')).toEqual(drawVisitor('a'));
    expect(new Set(Array.from({ length: 20 }, (_, i) => JSON.stringify(drawVisitor(`id-${i}`)))).size).toBeGreaterThan(17);
  });
});
