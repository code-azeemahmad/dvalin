import { HOME_URL, isInternal, LinkTarget } from './address';

export interface HistoryEntry {
  url: string;
  /** The year the page is shown from; null means today */
  year: number | null;
}

export interface BrowserSession {
  entries: readonly HistoryEntry[];
  index: number;
  /** The year on the dial. It stays set while the user searches or visits the start page. */
  year: number | null;
}

export type SessionAction =
  | { type: 'visit'; target: LinkTarget }
  | { type: 'step'; by: 1 | -1 }
  | { type: 'setYear'; year: number | null };

export const INITIAL_SESSION: BrowserSession = { entries: [{ url: HOME_URL, year: null }], index: 0, year: null };

/** Searches always run today, also while the user browses an earlier year. */
const followsDial = (url: string): boolean => !isInternal(url);

function visit(session: BrowserSession, url: string, year: number | null): BrowserSession {
  const entry = { url, year: followsDial(url) ? year : null };
  const entries = [...session.entries.slice(0, session.index + 1), entry];
  return { entries, index: entries.length - 1, year };
}

export function browserSessionReducer(session: BrowserSession, action: SessionAction): BrowserSession {
  const current = session.entries[session.index];
  switch (action.type) {
    case 'visit':
      return visit(session, action.target.url, session.year ?? action.target.year ?? null);
    case 'setYear':
      if (action.year === session.year) return session;
      return followsDial(current.url) ? visit(session, current.url, action.year) : { ...session, year: action.year };
    case 'step': {
      const index = session.index + action.by;
      const entry = session.entries[index];
      if (!entry) return session;
      return { ...session, index, year: followsDial(entry.url) ? entry.year : session.year };
    }
  }
}
