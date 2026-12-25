import { useMemo, useState } from 'react';
import { findMatches, TextRange } from './textSearch';

export interface FindState {
  query: string;
  replacement: string;
  matchCase: boolean;
}

const NO_MATCHES: readonly TextRange[] = [];

/** Finds text in the current document while the find bar is open. */
export function useFind(content: string) {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [focusRequest, setFocusRequest] = useState<number>(0);
  const [state, setState] = useState<FindState>({ query: '', replacement: '', matchCase: false });
  const [position, setPosition] = useState<number>(0);

  const matches = useMemo(
    () => (isOpen ? findMatches(content, state.query, state.matchCase) : NO_MATCHES),
    [isOpen, content, state.query, state.matchCase]
  );
  const activeMatch = matches.length === 0 ? 0 : Math.min(position, matches.length - 1);

  return {
    isOpen,
    focusRequest,
    state,
    matches,
    activeMatch,
    open(selectedText: string): void {
      if (selectedText && !selectedText.includes('\n')) setState((previous) => ({ ...previous, query: selectedText }));
      setIsOpen(true);
      setFocusRequest((request) => request + 1);
    },
    close: (): void => setIsOpen(false),
    change(next: Partial<FindState>): void {
      setState((previous) => ({ ...previous, ...next }));
      if (next.replacement === undefined) setPosition(0);
    },
    step(by: 1 | -1): void {
      if (matches.length > 0) setPosition((activeMatch + by + matches.length) % matches.length);
    },
  };
}
