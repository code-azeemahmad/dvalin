import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SOCIAL_LINKS } from '@/components/retro/MySocialsModal';
import { APP_REGISTRY } from '@/features/desktop/appRegistry';
import { DEFAULT_THEME_ID, getTheme, getThemeVariables } from '@/features/desktop/themes';
import { buildRobotsTxt, buildSitemap, renderHead } from '../../seo/seoPlugin';
import { buildJsonLd, DEFAULT_SITE_URL, isIndexable, PAGES, resolveSiteUrl } from '../../seo/site';

const SITE_URL = 'https://example.org';
const readPage = (file: string): Document => new DOMParser().parseFromString(readFileSync(file, 'utf8'), 'text/html');
const visibleText = (file: string): string => (readPage(file).body.textContent ?? '').replace(/\s+/g, ' ');

describe('site address', () => {
  it('prefers SITE_URL, then the Vercel production domain, then the public site', () => {
    expect(resolveSiteUrl({ SITE_URL: 'https://a.example/', VERCEL_PROJECT_PRODUCTION_URL: 'b.example' })).toBe('https://a.example');
    expect(resolveSiteUrl({ VERCEL_PROJECT_PRODUCTION_URL: 'b.example' })).toBe('https://b.example');
    expect(resolveSiteUrl({})).toBe(DEFAULT_SITE_URL);
  });

  it('never uses the address of a preview deployment', () => {
    expect(resolveSiteUrl({ VERCEL_ENV: 'preview', VERCEL_URL: 'dvalin-abc123.vercel.app' })).toBe(DEFAULT_SITE_URL);
  });

  it.each(['not a url', 'ftp://a.example', 'https://a.example/?x=1'])('refuses %s', (address) => {
    expect(() => resolveSiteUrl({ SITE_URL: address })).toThrow(/SITE_URL/);
  });
});

describe('indexing', () => {
  it('is on in production and in builds outside Vercel', () => {
    for (const env of [{ VERCEL_ENV: 'production' }, {}, { VERCEL_ENV: '' }]) {
      expect(isIndexable(env)).toBe(true);
      expect(JSON.stringify(renderHead(PAGES[0], SITE_URL, isIndexable(env)))).not.toContain('noindex');
    }
  });

  it('is off on previews', () => {
    expect(isIndexable({ VERCEL_ENV: 'preview' })).toBe(false);
    for (const page of PAGES) expect(JSON.stringify(renderHead(page, SITE_URL, false))).toContain('noindex');
  });
});

describe('pages', () => {
  it('have their own title, description and address, of a length that search results show', () => {
    for (const key of ['title', 'description', 'path', 'file'] as const) {
      expect(new Set(PAGES.map((page) => page[key])).size).toBe(PAGES.length);
    }
    for (const { title, description } of PAGES) {
      expect(title.length).toBeLessThanOrEqual(60);
      expect(description.length).toBeGreaterThanOrEqual(70);
      expect(description.length).toBeLessThanOrEqual(160);
      // Vite writes attributes as they are
      expect(title + description).not.toMatch(/["<>&]/);
    }
  });

  it.each(PAGES.map(({ file }) => [file]))('%s has one main heading, and leaves the head to the plugin', (file) => {
    const page = readPage(file);
    expect(page.querySelectorAll('h1')).toHaveLength(1);
    expect(page.querySelector('title, meta[name=description], link[rel=canonical]')).toBeNull();
    expect(page.documentElement.lang).toBe('en');
  });

  it('give every image a text and a size', () => {
    for (const { file } of PAGES) {
      for (const image of readPage(file).querySelectorAll('img')) {
        expect(image.hasAttribute('alt') && image.hasAttribute('width') && image.hasAttribute('height')).toBe(true);
      }
    }
  });

  it('link to each other', () => {
    expect(readPage('index.html').querySelector('a[href="./about"]')).not.toBeNull();
    expect(readPage('about.html').querySelector('a[href="./"]')).not.toBeNull();
  });

  it('About names every app that visitors would look for, and no hidden one', () => {
    const text = visibleText('about.html');
    const omitted = ['about', 'licenses', 'erase-memory', 'shut-down'];
    for (const { id, title, isHidden } of Object.values(APP_REGISTRY)) {
      if (omitted.includes(id)) continue;
      if (isHidden) expect(text).not.toContain(title);
      else expect(text).toContain(title);
    }
  });
});

describe('sitemap and robots.txt', () => {
  it('list exactly the canonical addresses', () => {
    const sitemap = new DOMParser().parseFromString(buildSitemap(SITE_URL), 'application/xml');
    const listed = Array.from(sitemap.querySelectorAll('loc')).map((loc) => loc.textContent);
    const canonicals = PAGES.map((page) => renderHead(page, SITE_URL, true).find(({ attrs }) => attrs?.rel === 'canonical')?.attrs?.href);
    expect(listed).toEqual(canonicals);
    expect(listed).toEqual(['https://example.org/', 'https://example.org/about']);
  });

  it('let crawlers in and point to the sitemap', () => {
    expect(buildRobotsTxt(SITE_URL)).toBe('User-agent: *\nAllow: /\n\nSitemap: https://example.org/sitemap.xml\n');
  });
});

describe('structured data', () => {
  const nodes = PAGES.map((page) => ({ page, graph: buildJsonLd(page, SITE_URL)['@graph'] }));

  it('names the site on the home page and the app on About', () => {
    expect(nodes[0].graph[0]).toMatchObject({ '@type': 'WebSite', name: 'Dvalin OS', url: 'https://example.org/' });
    expect(nodes[1].graph[0]).toMatchObject({ '@type': 'WebApplication', name: 'Dvalin OS', url: 'https://example.org/' });
  });

  it('claims no ratings or reviews', () => {
    expect(JSON.stringify(nodes)).not.toMatch(/"(aggregateRating|review)/);
  });

  it('says only what the page shows', () => {
    for (const { page, graph } of nodes) {
      const text = visibleText(page.file);
      const links = Array.from(readPage(page.file).querySelectorAll('a')).map((link) => link.getAttribute('href'));
      for (const node of graph) {
        expect(text).toContain(node.name);
        for (const url of (node.sameAs as string[] | undefined) ?? []) expect(links).toContain(url);
      }
    }
  });

  it('lists the same profiles as the desktop', () => {
    const person = nodes[1].graph.find((node) => node['@type'] === 'Person');
    const shown = SOCIAL_LINKS.filter(({ id }) => id !== 'website').map(({ url }) => url);
    expect(person?.sameAs).toEqual(shown);
    expect(person?.url).toBe(SOCIAL_LINKS.find(({ id }) => id === 'website')?.url);
  });
});

it('the colours before the desktop starts are those of the default theme', () => {
  const css = readFileSync('src/styles/index.css', 'utf8');
  for (const [name, value] of Object.entries(getThemeVariables(getTheme(DEFAULT_THEME_ID)))) {
    if (/^\d+ \d+ \d+$/.test(String(value))) expect(css).toContain(`${name}: ${value};`);
  }
});
