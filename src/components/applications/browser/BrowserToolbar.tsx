import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ExternalLink, Home, RotateCw } from 'lucide-react';
import { FIRST_ARCHIVE_YEAR, HOME_URL, isInternal, readSearchQuery } from '@/features/browser/address';

interface BrowserToolbarProps {
  url: string;
  year: number | null;
  canGoBack: boolean;
  canGoForward: boolean;
  onBack: () => void;
  onForward: () => void;
  onReload: () => void;
  onOpen: (typed: string) => void;
  onYearChange: (year: number | null) => void;
}

const BUTTON =
  'flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-white hover:bg-white/15 disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent focus-visible:outline focus-visible:outline-2 focus-visible:outline-tide-glow';

const toFieldText = (url: string): string => (url === HOME_URL ? '' : (readSearchQuery(url) ?? url));

export const BrowserToolbar: React.FC<BrowserToolbarProps> = (props) => {
  const { url, year, onOpen, onYearChange } = props;
  const [text, setText] = useState<string>(toFieldText(url));
  useEffect(() => setText(toFieldText(url)), [url]);

  const today = new Date().getFullYear();
  const pastYears = Array.from({ length: today - FIRST_ARCHIVE_YEAR }, (_, index) => today - 1 - index);

  return (
    <div className="flex h-11 shrink-0 items-center gap-2 border-b border-tide-line bg-tide-bar px-2.5">
      <div className="flex items-center gap-0.5">
        <button type="button" aria-label="Back" title="Back" onClick={props.onBack} disabled={!props.canGoBack} className={BUTTON}>
          <ArrowLeft className="h-4 w-4" />
        </button>
        <button type="button" aria-label="Forward" title="Forward" onClick={props.onForward} disabled={!props.canGoForward} className={BUTTON}>
          <ArrowRight className="h-4 w-4" />
        </button>
        <button type="button" aria-label="Reload" title="Reload" onClick={props.onReload} className={BUTTON}>
          <RotateCw className="h-3.5 w-3.5" />
        </button>
        <button type="button" aria-label="Start page" title="Start page" onClick={() => onOpen(HOME_URL)} className={BUTTON}>
          <Home className="h-3.5 w-3.5" />
        </button>
      </div>

      <form
        className="min-w-0 flex-1"
        onSubmit={(event) => {
          event.preventDefault();
          onOpen(text);
        }}
      >
        <input
          type="text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onFocus={(event) => event.target.select()}
          placeholder="Search or type an address"
          aria-label="Address"
          spellCheck={false}
          className="h-7 w-full rounded-md border border-black/50 bg-tide-abyss px-3 font-mono text-xs text-tide-ice outline-none placeholder:text-tide-mist focus:border-tide-glow select-text"
        />
      </form>

      <select
        value={year ?? ''}
        onChange={(event) => onYearChange(event.target.value ? Number(event.target.value) : null)}
        aria-label="Year to browse"
        title="Open sites as they were in this year"
        className={`h-7 cursor-pointer rounded-md border border-black/50 px-1.5 font-mono text-xs font-bold outline-none focus-visible:ring-2 focus-visible:ring-tide-glow ${
          year === null ? 'bg-tide-abyss text-tide-ice' : 'bg-[#ffd75e] text-ink'
        }`}
      >
        <option value="">Today</option>
        {pastYears.map((past) => (
          <option key={past} value={past}>{past}</option>
        ))}
      </select>

      {!isInternal(url) && (
        <a href={url} target="_blank" rel="noopener noreferrer" aria-label="Open in a new tab" title="Open in a new tab" className={BUTTON}>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      )}
    </div>
  );
};
