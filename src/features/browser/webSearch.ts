import { isWebUrl } from './browserFrame';

/**
 * Search services that allow requests straight from a web page. The big search engines cannot be used:
 * through the proxy they show a bot check (DuckDuckGo, Google, Brave) or unrelated results (Bing).
 */

const RESULT_COUNT = 6;
const TIMEOUT_MS = 12_000;

export interface SearchResult {
  title: string;
  url: string;
  summary: string;
}

export interface SearchSource {
  name: string;
  search: (query: string) => Promise<SearchResult[]>;
}

type MwmblAnswer = { url: string; title: { value: string }[]; extract: { value: string }[] }[];

interface WikipediaAnswer {
  query: { search: { title: string; snippet: string }[] };
}

interface HackerNewsAnswer {
  hits: { title: string; url?: string; points: number; num_comments: number; objectID: string }[];
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`Search answered ${response.status}`);
  return (await response.json()) as T;
}

/** The parsed document is never attached to this page, so nothing in it can run or load. */
const toPlainText = (html: string): string => new DOMParser().parseFromString(html, 'text/html').body.textContent ?? '';

async function searchWikipedia(query: string): Promise<SearchResult[]> {
  const answer = await fetchJson<WikipediaAnswer>(
    `https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srlimit=${RESULT_COUNT}&srsearch=${encodeURIComponent(query)}`
  );
  return answer.query.search.map(({ title, snippet }) => ({
    title,
    url: `https://en.m.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`,
    summary: toPlainText(snippet),
  }));
}

async function searchHackerNews(query: string): Promise<SearchResult[]> {
  const answer = await fetchJson<HackerNewsAnswer>(
    `https://hn.algolia.com/api/v1/search?tags=story&hitsPerPage=${RESULT_COUNT}&query=${encodeURIComponent(query)}`
  );
  return answer.hits.map(({ title, url, points, num_comments: comments, objectID }) => ({
    title,
    url: isWebUrl(url) ? url : `https://news.ycombinator.com/item?id=${encodeURIComponent(objectID)}`,
    summary: `${points} points, ${comments} comments on Hacker News`,
  }));
}

async function searchMwmbl(query: string): Promise<SearchResult[]> {
  const answer = await fetchJson<MwmblAnswer>(`https://mwmbl.org/api/v1/search/?s=${encodeURIComponent(query)}`);
  const join = (parts: { value: string }[]): string => parts.map(({ value }) => value).join('');
  return answer
    .filter(({ url }) => isWebUrl(url))
    .slice(0, RESULT_COUNT + 2)
    .map(({ url, title, extract }) => ({ title: join(title), url, summary: join(extract) }));
}

/** In the order they are shown. A source rejects when it is offline, blocked or answers something unexpected. */
export const SEARCH_SOURCES: readonly SearchSource[] = [
  { name: 'Web, by Mwmbl', search: searchMwmbl },
  { name: 'Wikipedia', search: searchWikipedia },
  { name: 'Hacker News', search: searchHackerNews },
];
