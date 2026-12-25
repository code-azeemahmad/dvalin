import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { BrowserApp } from '@/components/applications/BrowserApp';

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;

const button = (name: string) =>
  Array.from(container.querySelectorAll('button')).find((el) => (el.getAttribute('aria-label') ?? el.textContent)?.trim() === name)!;
const click = (name: string) => act(() => button(name).click());
const type = (field: HTMLInputElement | HTMLSelectElement, value: string) =>
  act(() => {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value')!.set!.call(field, value);
    field.dispatchEvent(new Event(field instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
  });
const address = () => container.querySelector<HTMLInputElement>('input[aria-label="Address"]')!;
const open = (text: string) => {
  type(address(), text);
  return act(async () => {
    address().form!.requestSubmit();
    await new Promise((resolve) => setTimeout(resolve, 20)); // the search answers
  });
};
const frame = () => container.querySelector('iframe');
const start = async (hasProxy: boolean) => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) =>
    url.startsWith('/api/proxy')
      ? new Response(null, { headers: hasProxy ? { 'X-WebOS-Proxy': '1' } : {} })
      : url.includes('mwmbl')
        ? Response.json([{ url: 'https://found.example/', title: [{ value: 'Found it' }], extract: [] }])
        : new Response('', { status: 500 })
  ));
  await act(async () => root.render(<BrowserApp />));
};
const send = (data: unknown) =>
  act(async () => void window.dispatchEvent(new MessageEvent('message', { source: frame()!.contentWindow, data })));

beforeEach(() => {
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

describe('BrowserApp', () => {
  it('shows each search source on its own, also when others fail, and opens a result', async () => {
    await start(true);
    await open('something');
    expect(container.textContent).toContain('Found it');
    expect(container.textContent).toContain('No answer. Check your connection');
    click('Found it');
    expect(frame()!.getAttribute('src')).toContain(encodeURIComponent('https://found.example/'));
    await act(async () => {
      button('Back').click();
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    expect(address().value).toBe('something');
  });

  it('opens a site that refuses framing as a saved copy when there is no proxy, or directly on request', async () => {
    await start(false);
    click('Hacker News');
    expect(frame()!.getAttribute('src')).toBe('https://web.archive.org/web/2if_/https://news.ycombinator.com/');
    expect(container.textContent).toContain('saved copy');
    click('Open the site directly');
    expect(frame()!.getAttribute('src')).toBe('https://news.ycombinator.com/');
    click('Go back to the usual view');
    expect(frame()!.getAttribute('src')).toContain('web.archive.org');
  });

  it('travels to another year and offers the sites of that time', async () => {
    await start(false);
    type(container.querySelector<HTMLInputElement>('input[type="range"]')!, '1997');
    expect(button('GeoCities')).toBeDefined();
    expect(button('GitHub')).toBeUndefined();
    click('NASA');
    expect(frame()!.getAttribute('src')).toBe('https://web.archive.org/web/1997if_/http://www.nasa.gov/');
    type(container.querySelector('select')!, '2005');
    expect(frame()!.getAttribute('src')).toContain('/web/2005if_/');
  });

  it('follows links in a page, and explains a failure with ways to go on', async () => {
    await start(true);
    await open('a.example');
    await send({ type: 'WEBOS_NAVIGATE', url: 'https://b.example/next' });
    expect(address().value).toBe('https://b.example/next');
    await send({ type: 'WEBOS_ERROR', message: 'The website took too long to answer.' });
    const alert = container.querySelector('[role="alert"]')!;
    expect(alert.textContent).toContain('b.example did not open');
    expect(alert.textContent).toContain('too long');
    click('Try again');
    expect(container.querySelector('[role="alert"]')).toBeNull();
  });
});
