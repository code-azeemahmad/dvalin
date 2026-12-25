import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { PixelIcon } from '@/components/shared/PixelIcon';
import { getSites } from './sites';
import { YearDial } from './YearDial';

interface StartPageProps {
  year: number | null;
  onOpen: (typed: string) => void;
  onYearChange: (year: number | null) => void;
}

export const StartPage: React.FC<StartPageProps> = ({ year, onOpen, onYearChange }) => {
  const [query, setQuery] = useState<string>('');

  return (
    <div className="h-full w-full overflow-y-auto bg-tide-deep px-8 py-7 text-tide-ice">
      <div className="mx-auto max-w-2xl">
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            if (query.trim()) onOpen(query);
          }}
          className="flex items-center gap-2 rounded-xl border-2 border-black bg-porcelain py-1.5 pl-4 pr-1.5 focus-within:ring-2 focus-within:ring-tide-glow"
        >
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search the web or type an address"
            aria-label="Search the web or type an address"
            className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink/60 select-text"
          />
          <button
            type="submit"
            className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 font-mono text-xs font-bold text-white hover:bg-tide-bar focus-visible:outline focus-visible:outline-2 focus-visible:outline-tide-glow"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            Search
          </button>
        </form>

        <section className="mt-7" aria-label="Year">
          <YearDial year={year} onChange={onYearChange} />
          <p className="mt-3 text-xs leading-relaxed text-tide-mist">
            {year === null
              ? 'Move the dial back to open sites as they looked in an earlier year.'
              : `Sites open as the Internet Archive saved them around ${year}. Some pages were never saved.`}
          </p>
        </section>

        <ul className="mt-6 grid grid-cols-4 gap-y-3">
          {getSites(year).map((site) => (
            <li key={site.name} className="flex justify-center">
              <button
                type="button"
                onClick={() => onOpen(site.url)}
                title={site.url}
                className="group flex w-24 cursor-pointer flex-col items-center gap-2 rounded-xl py-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-tide-glow"
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-xl border border-black/40 bg-porcelain shadow-md transition-transform duration-150 group-hover:-translate-y-1 group-active:translate-y-0 motion-reduce:transition-none">
                  <PixelIcon name={site.icon} className="h-9 w-9" />
                </span>
                <span className="font-mono text-xs font-bold text-white">{site.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
