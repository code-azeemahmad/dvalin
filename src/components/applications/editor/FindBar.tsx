import React, { useEffect, useRef } from 'react';
import { ArrowDown, ArrowUp, CaseSensitive, X } from 'lucide-react';
import type { FindState } from '@/features/editor/useFind';

interface FindBarProps {
  state: FindState;
  matchCount: number;
  activeMatch: number;
  /** Changes every time the user asks for the bar, so it can take the focus again */
  focusRequest: number;
  onChange: (change: Partial<FindState>) => void;
  onStep: (by: 1 | -1) => void;
  onReplace: () => void;
  onReplaceAll: () => void;
  onClose: () => void;
}

const FIELD =
  'h-7 w-40 rounded-md border border-black/50 bg-tide-abyss px-2 font-mono text-xs text-tide-ice outline-none placeholder:text-tide-mist focus:border-tide-glow select-text';
const BUTTON =
  'flex h-7 min-w-7 cursor-pointer items-center justify-center rounded-md px-1.5 text-xs text-white hover:bg-white/15 disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent focus-visible:outline focus-visible:outline-2 focus-visible:outline-tide-glow';

export const FindBar: React.FC<FindBarProps> = (props) => {
  const { state, matchCount, activeMatch, focusRequest, onChange, onStep, onClose } = props;
  const queryRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    queryRef.current?.focus();
    queryRef.current?.select();
  }, [focusRequest]);

  const hasMatches = matchCount > 0;
  return (
    <div
      role="search"
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose();
      }}
      className="flex shrink-0 flex-wrap items-center gap-1 border-b border-tide-line bg-tide-bar px-2.5 py-1.5"
    >
      <input
        ref={queryRef}
        type="text"
        value={state.query}
        onChange={(event) => onChange({ query: event.target.value })}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return;
          event.preventDefault();
          onStep(event.shiftKey ? -1 : 1);
        }}
        placeholder="Find"
        aria-label="Find"
        className={FIELD}
      />
      <span aria-live="polite" className="w-[4.5rem] text-center text-[11px] tabular-nums text-tide-ice">
        {state.query ? (hasMatches ? `${activeMatch + 1} of ${matchCount}` : 'No matches') : ''}
      </span>
      <button type="button" aria-label="Previous match" title="Previous match (Shift+Enter)" disabled={!hasMatches} onClick={() => onStep(-1)} className={BUTTON}>
        <ArrowUp className="h-3.5 w-3.5" />
      </button>
      <button type="button" aria-label="Next match" title="Next match (Enter)" disabled={!hasMatches} onClick={() => onStep(1)} className={BUTTON}>
        <ArrowDown className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        aria-label="Match case"
        aria-pressed={state.matchCase}
        title="Match case"
        onClick={() => onChange({ matchCase: !state.matchCase })}
        className={`${BUTTON} ${state.matchCase ? 'bg-white/20' : ''}`}
      >
        <CaseSensitive className="h-4 w-4" />
      </button>
      <input
        type="text"
        value={state.replacement}
        onChange={(event) => onChange({ replacement: event.target.value })}
        placeholder="Replace with"
        aria-label="Replace with"
        className={`${FIELD} ml-2`}
      />
      <button type="button" disabled={!hasMatches} onClick={props.onReplace} className={BUTTON}>Replace</button>
      <button type="button" disabled={!hasMatches} onClick={props.onReplaceAll} className={BUTTON}>Replace all</button>
      <button type="button" aria-label="Close find" title="Close (Esc)" onClick={onClose} className={`${BUTTON} ml-auto`}>
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};
