import { afterEach, describe, it, expect, vi } from 'vitest';
import { SEARCH_SOURCES } from '@/features/browser/webSearch';

const search = (name: string) => SEARCH_SOURCES.find((source) => source.name.includes(name))!.search('linux & more');
const stubFetch = (answer: Response) => {
  const fetch = vi.fn().mockResolvedValue(answer);
  vi.stubGlobal('fetch', fetch);
  return fetch;
};
afterEach(() => vi.unstubAllGlobals());

describe('search sources', () => {
  it('reads web results and drops addresses that are not web pages', async () => {
    const fetch = stubFetch(
      Response.json([
        { url: 'https://a.example/', title: [{ value: 'About ' }, { value: 'Linux' }], extract: [{ value: '<b>text</b>' }] },
        { url: 'javascript:alert(1)', title: [], extract: [] },
      ])
    );
    expect(await search('Mwmbl')).toEqual([{ title: 'About Linux', url: 'https://a.example/', summary: '<b>text</b>' }]);
    expect(fetch.mock.calls[0][0]).toContain('s=linux%20%26%20more');
  });

  it('turns Wikipedia snippets into plain text', async () => {
    const snippet = 'The <span class="searchmatch">Linux</span> kernel &amp; <img src=x onerror=alert(1)>more';
    stubFetch(Response.json({ query: { search: [{ title: 'Linux kernel', snippet }] } }));
    expect(await search('Wikipedia')).toEqual([
      { title: 'Linux kernel', url: 'https://en.m.wikipedia.org/wiki/Linux_kernel', summary: 'The Linux kernel & more' },
    ]);
  });

  it('opens the discussion when a Hacker News story has no usable link', async () => {
    const hit = { title: 'Ask', points: 1, num_comments: 0 };
    stubFetch(Response.json({ hits: [{ ...hit, url: 'https://card.example/', objectID: '1' }, { ...hit, url: 'javascript:alert(1)', objectID: '2' }] }));
    expect((await search('Hacker News')).map(({ url }) => url)).toEqual(['https://card.example/', 'https://news.ycombinator.com/item?id=2']);
  });

  it.each(['Mwmbl', 'Wikipedia', 'Hacker News'])('%s rejects on an error or an unexpected answer', async (name) => {
    stubFetch(new Response('', { status: 500 }));
    await expect(search(name)).rejects.toThrow('500');
    stubFetch(Response.json({ error: 'x' }));
    await expect(search(name)).rejects.toThrow();
  });
});
