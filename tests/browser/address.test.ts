import { describe, it, expect } from 'vitest';
import {
  chooseRoute,
  getFrameSource,
  HOME_URL,
  readSearchQuery,
  resolveLink,
  toAddress,
} from '@/features/browser/address';

describe('toAddress', () => {
  it.each([
    ['', HOME_URL],
    ['  wikipedia.org ', 'https://wikipedia.org'],
    ['http://tinycorelinux.net/', 'http://tinycorelinux.net/'],
    ['HTTPS://Example.com/a', 'HTTPS://Example.com/a'],
    [HOME_URL, HOME_URL],
  ])('turns %j into %j', (typed, address) => expect(toAddress(typed)).toBe(address));

  it('searches for everything else', () => expect(readSearchQuery(toAddress('linux & more'))).toBe('linux & more'));

  it.each(['javascript:alert(document.cookie)', 'data:text/html,<b>hi.there</b>', 'file:///etc/passwd', 'what is node.js?'])(
    'never opens %s as an address',
    (typed) => expect(toAddress(typed)).toMatch(/^dvalin:\/\/search\?q=/)
  );
});

describe('resolveLink', () => {
  it('keeps ordinary links', () => expect(resolveLink('https://a.example/')).toEqual({ url: 'https://a.example/' }));
  it('reads the page and the year out of an archive link', () => {
    expect(resolveLink('https://web.archive.org/web/19991116151216if_/http://www.yahoo.com/news?a=1')).toEqual({
      url: 'http://www.yahoo.com/news?a=1',
      year: 1999,
    });
  });
});

describe('chooseRoute', () => {
  const base = { url: 'https://github.com/', year: null, hasProxy: false, preferDirect: false, isSecurePage: true };

  it('uses the proxy when there is one, unless asked not to', () => {
    expect(chooseRoute({ ...base, hasProxy: true })).toBe('proxy');
    expect(chooseRoute({ ...base, hasProxy: true, preferDirect: true })).toBe('direct');
  });
  it('opens a saved copy when a year is chosen, with or without a proxy', () => {
    expect(chooseRoute({ ...base, year: 1999, hasProxy: true })).toBe('archive');
    expect(chooseRoute({ ...base, year: 1999, preferDirect: true })).toBe('archive');
  });
  it('without a proxy, opens sites that allow framing directly and others as a saved copy', () => {
    expect(chooseRoute({ ...base, url: 'https://en.m.wikipedia.org/wiki/Linux' })).toBe('direct');
    expect(chooseRoute(base)).toBe('archive');
    expect(chooseRoute({ ...base, preferDirect: true })).toBe('direct');
    expect(chooseRoute({ ...base, url: 'https://notwikipedia.org.evil.example/' })).toBe('archive');
  });
  it('never opens http directly inside an https page, which the host browser would block', () => {
    expect(chooseRoute({ ...base, url: 'http://wiby.org/', preferDirect: true })).toBe('archive');
    expect(chooseRoute({ ...base, url: 'http://wiby.org/', isSecurePage: false })).toBe('direct');
  });
});

describe('getFrameSource', () => {
  const url = 'https://a.example/?x=1&y=2';
  it('builds the frame address for each route', () => {
    expect(getFrameSource(url, 'direct', null, false)).toBe(url);
    expect(getFrameSource(url, 'proxy', null, true)).toBe(`/api/proxy?url=${encodeURIComponent(url)}`);
    expect(getFrameSource(url, 'archive', 1999, false)).toBe(`https://web.archive.org/web/1999if_/${url}`);
    expect(getFrameSource(url, 'archive', null, false)).toBe(`https://web.archive.org/web/2if_/${url}`);
    expect(getFrameSource(url, 'archive', 1999, true)).toBe(
      `/api/proxy?url=${encodeURIComponent(`https://web.archive.org/web/1999if_/${url}`)}`
    );
  });
});
