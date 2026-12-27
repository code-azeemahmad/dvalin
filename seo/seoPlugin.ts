import type { HtmlTagDescriptor, Plugin } from 'vite';
import { buildJsonLd, isIndexable, PAGES, resolveSiteUrl, SHARE_IMAGE, SITE_NAME, type Env, type SeoPage } from './site.js';

const NOINDEX: HtmlTagDescriptor = { tag: 'meta', attrs: { name: 'robots', content: 'noindex' }, injectTo: 'head' };

/** The part of a page's head that search engines and link previews read. */
export function renderHead(page: SeoPage, siteUrl: string, indexable: boolean): HtmlTagDescriptor[] {
  const { title, description, path } = page;
  const url = `${siteUrl}${path}`;
  const image = `${siteUrl}${SHARE_IMAGE.path}`;
  const named = { description, 'twitter:card': 'summary_large_image' };
  const properties = {
    'og:type': 'website',
    'og:site_name': SITE_NAME,
    'og:title': title,
    'og:description': description,
    'og:url': url,
    'og:image': image,
    'og:image:width': String(SHARE_IMAGE.width),
    'og:image:height': String(SHARE_IMAGE.height),
    'og:image:alt': SHARE_IMAGE.alt,
  };
  const tags: HtmlTagDescriptor[] = [
    { tag: 'title', children: title },
    ...Object.entries(named).map(([name, content]) => ({ tag: 'meta', attrs: { name, content } })),
    { tag: 'link', attrs: { rel: 'canonical', href: url } },
    ...Object.entries(properties).map(([property, content]) => ({ tag: 'meta', attrs: { property, content } })),
    // "<" could otherwise close the script early
    { tag: 'script', attrs: { type: 'application/ld+json' }, children: JSON.stringify(buildJsonLd(page, siteUrl)).replace(/</g, '\\u003c') },
  ];
  return [...tags.map((tag) => ({ ...tag, injectTo: 'head' as const })), ...(indexable && page.isSearchable ? [] : [NOINDEX])];
}

export const buildRobotsTxt = (siteUrl: string): string => `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`;

export function buildSitemap(siteUrl: string): string {
  const urls = PAGES.filter(({ isSearchable }) => isSearchable).map(({ path }) => `  <url><loc>${siteUrl}${path}</loc></url>`);
  return ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...urls, '</urlset>', ''].join('\n');
}

/** Fills the head of every page, and writes robots.txt and sitemap.xml from the same list. The sitemap leaves out pages that are not for search. */
export function seoPlugin(env: Env = process.env): Plugin {
  const siteUrl = resolveSiteUrl(env);
  const indexable = isIndexable(env);
  return {
    name: 'webos-seo',
    transformIndexHtml(_, { path }) {
      const page = PAGES.find(({ file }) => path === `/${file}`);
      return page && renderHead(page, siteUrl, indexable);
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: buildRobotsTxt(siteUrl) });
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: buildSitemap(siteUrl) });
    },
  };
}
