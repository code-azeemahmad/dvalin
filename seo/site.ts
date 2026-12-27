/** What search engines and link previews are told. Used at build time only. */

/** The public site. Set SITE_URL to publish the build somewhere else. */
export const DEFAULT_SITE_URL = 'https://dvalin.azeemahmad.me';
export const SITE_NAME = 'Dvalin OS';

export type Env = Record<string, string | undefined>;

export interface SeoPage {
  /** Next to index.html */
  file: string;
  /** Without .html: vercel.json sends the other form here */
  path: string;
  /** Whether search engines may show it. robots.txt must still let them in, or they never read the noindex. */
  isSearchable: boolean;
  title: string;
  description: string;
}

export const PAGES: readonly SeoPage[] = [
  {
    file: 'index.html',
    path: '/',
    isSearchable: true,
    title: 'Dvalin OS: A Linux Desktop in Your Browser',
    description: 'Start a retro desktop in your browser, with a real Linux terminal, a text editor, music and a digging game. Made by Azeem Ahmad.',
  },
  {
    file: 'about.html',
    path: '/about',
    // A search for Dvalin OS should find the OS, and nothing beside it
    isSearchable: false,
    title: 'About Dvalin OS: Real Linux in a Browser Tab',
    description: 'How Dvalin OS runs a real Linux system inside a browser tab, which apps it has, what stays on your device, and who made it.',
  },
];

export const SHARE_IMAGE = {
  path: '/assets/images/share-card.jpg',
  width: 1200,
  height: 630,
  alt: 'The Dvalin OS desktop, with its icons, dock and an open window',
} as const;

const CREATOR = {
  '@type': 'Person',
  name: 'Azeem Ahmad',
  url: 'https://azeemahmad.me/',
} as const;

const CREATOR_PROFILES = [
  'https://x.com/azeemnadeemy',
  'https://www.instagram.com/azeemahmad.me/',
  'https://www.youtube.com/@AzeemAhmad-v7o',
  'https://www.linkedin.com/in/azeem-ahmad327',
  'https://github.com/code-azeemahmad',
];

/** The address of the site without a slash at the end. */
export function resolveSiteUrl(env: Env): string {
  const address = env.SITE_URL || (env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}` : DEFAULT_SITE_URL);
  const url = URL.canParse(address) ? new URL(address) : null;
  if (!url || !/^https?:$/.test(url.protocol) || url.search || url.hash) {
    throw new Error(`SITE_URL must be a web address without a query, such as ${DEFAULT_SITE_URL}. It is "${address}".`);
  }
  return url.href.replace(/\/+$/, '');
}

/** Only Vercel's previews are kept out of search. Builds elsewhere have no VERCEL_ENV and stay in. */
export const isIndexable = ({ VERCEL_ENV }: Env): boolean => !VERCEL_ENV || VERCEL_ENV === 'production';

interface JsonLdNode {
  '@type': string;
  name: string;
  [property: string]: unknown;
}

export function buildJsonLd({ path, description }: SeoPage, siteUrl: string): { '@context': string; '@graph': JsonLdNode[] } {
  const creatorId = `${siteUrl}/#creator`;
  const isHome = path === '/';
  const subject: JsonLdNode = isHome
    ? { '@type': 'WebSite', '@id': `${siteUrl}/#website`, name: SITE_NAME, url: `${siteUrl}/`, description, inLanguage: 'en', creator: { '@id': creatorId } }
    : {
        '@type': 'WebApplication',
        '@id': `${siteUrl}/#app`,
        name: SITE_NAME,
        url: `${siteUrl}/`,
        description,
        applicationCategory: 'EntertainmentApplication',
        operatingSystem: 'Any',
        browserRequirements: 'Requires JavaScript and WebAssembly',
        isAccessibleForFree: true,
        image: `${siteUrl}${SHARE_IMAGE.path}`,
        creator: { '@id': creatorId },
      };
  // The profiles are linked on About only
  const creator: JsonLdNode = { ...CREATOR, '@id': creatorId, ...(!isHome && { sameAs: CREATOR_PROFILES }) };
  return { '@context': 'https://schema.org', '@graph': [subject, creator] };
}
