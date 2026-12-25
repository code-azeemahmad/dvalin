import React, { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { SEARCH_SOURCES, SearchResult, SearchSource } from '@/features/browser/webSearch';

interface SearchPageProps {
  query: string;
  onOpen: (url: string) => void;
}

type Outcome = { state: 'searching' } | { state: 'failed' } | { state: 'found'; results: SearchResult[] };

function describeOutcome(outcome: Outcome): string | null {
  if (outcome.state === 'searching') return 'Searching…';
  if (outcome.state === 'failed') return 'No answer. Check your connection, then reload this page.';
  return outcome.results.length === 0 ? 'Nothing found here.' : null;
}

/** Each source shows its results as soon as it answers. */
const SourceResults: React.FC<SearchPageProps & { source: SearchSource }> = ({ source, query, onOpen }) => {
  const [outcome, setOutcome] = useState<Outcome>({ state: 'searching' });

  useEffect(() => {
    let isCurrent = true;
    const show = (next: Outcome): void => {
      if (isCurrent) setOutcome(next);
    };
    show({ state: 'searching' });
    source.search(query).then(
      (results) => show({ state: 'found', results }),
      () => show({ state: 'failed' })
    );
    return () => {
      isCurrent = false;
    };
  }, [source, query]);

  const notice = describeOutcome(outcome);
  return (
    <section className="mt-7">
      <h2 className="font-mono text-sm font-bold text-tide-glow">{source.name}</h2>
      {notice && <p role="status" className="mt-2 text-xs text-tide-mist">{notice}</p>}
      {outcome.state === 'found' && (
        <ul className="mt-2.5 space-y-4">
          {outcome.results.map((result) => (
            <li key={result.url}>
              <button
                type="button"
                onClick={() => onOpen(result.url)}
                className="cursor-pointer text-left text-[15px] font-semibold leading-snug text-white hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-tide-glow"
              >
                {result.title || result.url}
              </button>
              <div className="truncate font-mono text-[11px] text-tide-mist">{result.url}</div>
              <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-tide-ice/90">{result.summary}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export const SearchPage: React.FC<SearchPageProps> = ({ query, onOpen }) => (
  <div className="h-full w-full overflow-y-auto bg-tide-deep px-8 py-7 text-tide-ice select-text">
    <div className="mx-auto max-w-2xl">
      <h1 className="break-words text-xl font-bold text-white">{query}</h1>
      <a
        href={`https://duckduckgo.com/?q=${encodeURIComponent(query)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2 inline-flex items-center gap-1.5 text-xs text-tide-glow hover:underline"
      >
        Search with DuckDuckGo in a new tab
        <ExternalLink className="h-3 w-3" aria-hidden="true" />
      </a>
      {SEARCH_SOURCES.map((source) => (
        <SourceResults key={source.name} source={source} query={query} onOpen={onOpen} />
      ))}
    </div>
  </div>
);
